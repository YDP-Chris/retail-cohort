import type { TransactionData, CohortData, CohortRetention, LTVDataPoint, RevenueCohort } from '../types';

export const calculateCohorts = (transactions: TransactionData[]): CohortData => {
  // Group transactions by customer
  const customerTransactions = groupTransactionsByCustomer(transactions);

  // Calculate cohort assignments (based on first purchase month)
  const cohortAssignments = calculateCohortAssignments(customerTransactions);

  // Calculate retention rates
  const retention = calculateRetentionRates(customerTransactions, cohortAssignments);

  // Calculate LTV progression
  const ltv = calculateLTVProgression(customerTransactions);

  // Calculate revenue by cohort
  const revenue = calculateRevenueCohorts(customerTransactions, cohortAssignments);

  // Calculate summary statistics
  const summary = calculateSummary(transactions);

  return { retention, ltv, revenue, summary };
};

interface CustomerTransactions {
  customerId: string;
  transactions: TransactionData[];
  firstPurchase: Date;
  totalRevenue: number;
}

const groupTransactionsByCustomer = (transactions: TransactionData[]): CustomerTransactions[] => {
  const customerMap = new Map<string, TransactionData[]>();

  // Group by customer_id
  transactions.forEach(transaction => {
    const existing = customerMap.get(transaction.customer_id) || [];
    existing.push(transaction);
    customerMap.set(transaction.customer_id, existing);
  });

  // Convert to structured format
  return Array.from(customerMap.entries()).map(([customerId, customerTxns]) => {
    // Sort transactions by date
    customerTxns.sort((a, b) => a.order_date.getTime() - b.order_date.getTime());

    return {
      customerId,
      transactions: customerTxns,
      firstPurchase: customerTxns[0].order_date,
      totalRevenue: customerTxns.reduce((sum, txn) => sum + txn.revenue, 0)
    };
  });
};

const calculateCohortAssignments = (customers: CustomerTransactions[]): Map<string, string> => {
  const assignments = new Map<string, string>();

  customers.forEach(customer => {
    const cohortMonth = formatYearMonth(customer.firstPurchase);
    assignments.set(customer.customerId, cohortMonth);
  });

  return assignments;
};

const calculateRetentionRates = (
  customers: CustomerTransactions[],
  cohortAssignments: Map<string, string>
): CohortRetention[] => {
  // Group customers by cohort
  const cohortCustomers = new Map<string, CustomerTransactions[]>();

  customers.forEach(customer => {
    const cohort = cohortAssignments.get(customer.customerId)!;
    const existing = cohortCustomers.get(cohort) || [];
    existing.push(customer);
    cohortCustomers.set(cohort, existing);
  });

  // Calculate retention for each cohort
  return Array.from(cohortCustomers.entries()).map(([cohort, cohortCustomersList]) => {
    const cohortDate = parseYearMonth(cohort);
    const retentionPeriods = [0, 1, 2, 3, 4, 5, 6]; // 0-6 months
    const retentionCounts = retentionPeriods.map(period => {
      if (period === 0) return cohortCustomersList.length; // All customers active in month 0

      const targetMonth = new Date(cohortDate.getFullYear(), cohortDate.getMonth() + period, 1);
      const nextMonth = new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 1);

      return cohortCustomersList.filter(customer =>
        customer.transactions.some(txn =>
          txn.order_date >= targetMonth && txn.order_date < nextMonth
        )
      ).length;
    });

    const totalCustomers = cohortCustomersList.length;

    return {
      cohort,
      period0: 100, // Always 100% in month 0
      period1: totalCustomers > 0 ? (retentionCounts[1] / totalCustomers) * 100 : 0,
      period2: totalCustomers > 0 ? (retentionCounts[2] / totalCustomers) * 100 : 0,
      period3: totalCustomers > 0 ? (retentionCounts[3] / totalCustomers) * 100 : 0,
      period4: totalCustomers > 0 ? (retentionCounts[4] / totalCustomers) * 100 : 0,
      period5: totalCustomers > 0 ? (retentionCounts[5] / totalCustomers) * 100 : 0,
      period6: totalCustomers > 0 ? (retentionCounts[6] / totalCustomers) * 100 : 0,
      customerCount: totalCustomers
    };
  }).sort((a, b) => a.cohort.localeCompare(b.cohort));
};

const calculateLTVProgression = (customers: CustomerTransactions[]): LTVDataPoint[] => {
  const maxPeriods = 12; // Track up to 12 months
  const ltvData: LTVDataPoint[] = [];

  for (let period = 0; period < maxPeriods; period++) {
    const customerLTVs: number[] = [];

    customers.forEach(customer => {
      const periodEndDate = new Date(
        customer.firstPurchase.getFullYear(),
        customer.firstPurchase.getMonth() + period + 1,
        0 // Last day of the month
      );

      const cumulativeRevenue = customer.transactions
        .filter(txn => txn.order_date <= periodEndDate)
        .reduce((sum, txn) => sum + txn.revenue, 0);

      if (cumulativeRevenue > 0) {
        customerLTVs.push(cumulativeRevenue);
      }
    });

    if (customerLTVs.length > 0) {
      customerLTVs.sort((a, b) => a - b);
      const p25Index = Math.floor(customerLTVs.length * 0.25);
      const p75Index = Math.floor(customerLTVs.length * 0.75);

      ltvData.push({
        period,
        avgLTV: customerLTVs.reduce((sum, ltv) => sum + ltv, 0) / customerLTVs.length,
        p25: customerLTVs[p25Index] || 0,
        p75: customerLTVs[p75Index] || 0
      });
    }
  }

  return ltvData;
};

const calculateRevenueCohorts = (
  customers: CustomerTransactions[],
  cohortAssignments: Map<string, string>
): RevenueCohort[] => {
  const cohortRevenue = new Map<string, { totalRevenue: number; customerCount: number }>();

  customers.forEach(customer => {
    const cohort = cohortAssignments.get(customer.customerId)!;
    const existing = cohortRevenue.get(cohort) || { totalRevenue: 0, customerCount: 0 };
    existing.totalRevenue += customer.totalRevenue;
    existing.customerCount += 1;
    cohortRevenue.set(cohort, existing);
  });

  return Array.from(cohortRevenue.entries()).map(([cohort, data]) => ({
    cohort,
    totalRevenue: data.totalRevenue,
    customerCount: data.customerCount,
    avgRevenuePerCustomer: data.totalRevenue / data.customerCount
  })).sort((a, b) => a.cohort.localeCompare(b.cohort));
};

const calculateSummary = (transactions: TransactionData[]) => {
  const uniqueCustomers = new Set(transactions.map(t => t.customer_id));
  const totalRevenue = transactions.reduce((sum, t) => sum + t.revenue, 0);
  const dates = transactions.map(t => t.order_date).sort((a, b) => a.getTime() - b.getTime());

  return {
    totalTransactions: transactions.length,
    totalCustomers: uniqueCustomers.size,
    totalRevenue,
    avgOrderValue: totalRevenue / transactions.length,
    dateRange: {
      start: dates[0],
      end: dates[dates.length - 1]
    }
  };
};

// Helper functions
const formatYearMonth = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

const parseYearMonth = (yearMonth: string): Date => {
  const [year, month] = yearMonth.split('-').map(Number);
  return new Date(year, month - 1, 1); // month is 0-based in Date constructor
};