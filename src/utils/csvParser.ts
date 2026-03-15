import Papa from 'papaparse';
import type { TransactionData } from '../types';

interface RawCSVRow {
  order_date: string;
  customer_id: string;
  revenue: string;
  [key: string]: string;
}

export const parseCSV = (file: File): Promise<TransactionData[]> => {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      complete: (results: any) => {
        try {
          const transactions = processCSVData(results.data as RawCSVRow[]);
          resolve(transactions);
        } catch (error) {
          reject(error);
        }
      },
      error: (error: any) => {
        reject(new Error(`CSV parsing error: ${error.message}`));
      }
    });
  });
};

const processCSVData = (rawData: RawCSVRow[]): TransactionData[] => {
  const transactions: TransactionData[] = [];
  const errors: string[] = [];

  // Validate required columns exist
  if (rawData.length === 0) {
    throw new Error('CSV file is empty');
  }

  const firstRow = rawData[0];
  const requiredColumns = ['order_date', 'customer_id', 'revenue'];
  const missingColumns = requiredColumns.filter(col => !(col in firstRow));

  if (missingColumns.length > 0) {
    throw new Error(`Missing required columns: ${missingColumns.join(', ')}`);
  }

  // Process each row
  rawData.forEach((row, index) => {
    const lineNumber = index + 2; // Account for header row

    try {
      // Skip empty rows
      if (!row.order_date && !row.customer_id && !row.revenue) {
        return;
      }

      // Parse and validate order_date
      const orderDate = parseDate(row.order_date);
      if (!orderDate || isNaN(orderDate.getTime())) {
        errors.push(`Line ${lineNumber}: Invalid date format '${row.order_date}'`);
        return;
      }

      // Validate customer_id
      const customerId = row.customer_id?.trim();
      if (!customerId) {
        errors.push(`Line ${lineNumber}: Missing or empty customer_id`);
        return;
      }

      // Parse and validate revenue
      const revenue = parseFloat(row.revenue?.replace(/[$,]/g, '') || '0');
      if (isNaN(revenue) || revenue < 0) {
        errors.push(`Line ${lineNumber}: Invalid revenue value '${row.revenue}'`);
        return;
      }

      transactions.push({
        order_date: orderDate,
        customer_id: customerId,
        revenue: revenue
      });
    } catch (error) {
      errors.push(`Line ${lineNumber}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  });

  // Report errors if any, but continue if we have some valid data
  if (errors.length > 0) {
    console.warn('CSV parsing warnings:', errors);
  }

  if (transactions.length === 0) {
    throw new Error('No valid transactions found in CSV. ' + (errors.length > 0 ? 'Errors: ' + errors.slice(0, 3).join('; ') : ''));
  }

  // Sort transactions by date for consistent processing
  transactions.sort((a, b) => a.order_date.getTime() - b.order_date.getTime());

  return transactions;
};

const parseDate = (dateString: string): Date | null => {
  if (!dateString) return null;

  const cleaned = dateString.trim();

  // Try parsing with Date constructor (handles many common formats)
  const date = new Date(cleaned);

  // Additional validation for reasonable date range (last 10 years to next year)
  const now = new Date();
  const tenYearsAgo = new Date(now.getFullYear() - 10, 0, 1);
  const nextYear = new Date(now.getFullYear() + 1, 11, 31);

  if (date >= tenYearsAgo && date <= nextYear) {
    return date;
  }

  return null;
};