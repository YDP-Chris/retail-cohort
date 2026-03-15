export interface TransactionData {
  order_date: Date;
  customer_id: string;
  revenue: number;
}

export interface CohortRetention {
  cohort: string; // YYYY-MM format
  period0: number; // Month 0 retention (always 100%)
  period1: number; // Month 1 retention
  period2: number; // Month 2 retention
  period3: number; // Month 3 retention
  period4: number; // Month 4 retention
  period5: number; // Month 5 retention
  period6: number; // Month 6+ retention
  customerCount: number; // Total customers in this cohort
}

export interface LTVDataPoint {
  period: number; // Months since first purchase
  avgLTV: number; // Average cumulative revenue
  p25: number; // 25th percentile
  p75: number; // 75th percentile
}

export interface RevenueCohort {
  cohort: string; // YYYY-MM format
  totalRevenue: number;
  customerCount: number;
  avgRevenuePerCustomer: number;
}

export interface CohortData {
  retention: CohortRetention[];
  ltv: LTVDataPoint[];
  revenue: RevenueCohort[];
  summary: {
    totalTransactions: number;
    totalCustomers: number;
    totalRevenue: number;
    avgOrderValue: number;
    dateRange: {
      start: Date;
      end: Date;
    };
  };
}

export interface ChartDimensions {
  width: number;
  height: number;
  margin: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
}