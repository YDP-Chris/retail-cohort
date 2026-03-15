import React, { useCallback, useState } from 'react';
import { Upload, FileSpreadsheet, AlertCircle } from 'lucide-react';
import { parseCSV } from '../utils/csvParser';
import { calculateCohorts } from '../utils/cohortCalculator';
import type { TransactionData, CohortData } from '../types';

interface FileUploadProps {
  onDataUpload: (data: TransactionData[], cohorts: CohortData) => void;
  onUploadStart: () => void;
  onUploadError: (error: string) => void;
  onUploadComplete: () => void;
  isLoading: boolean;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  onDataUpload,
  onUploadStart,
  onUploadError,
  onUploadComplete,
  isLoading
}) => {
  const [isDragOver, setIsDragOver] = useState(false);

  const processFile = async (file: File) => {
    try {
      onUploadStart();

      // Parse CSV data
      const transactionData = await parseCSV(file);

      if (transactionData.length === 0) {
        throw new Error('No valid transaction data found in the CSV file');
      }

      // Calculate cohort metrics
      const cohortData = calculateCohorts(transactionData);

      onDataUpload(transactionData, cohortData);
      onUploadComplete();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to process file';
      onUploadError(errorMessage);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const files = Array.from(e.dataTransfer.files);
    const csvFile = files.find(file => file.type === 'text/csv' || file.name.endsWith('.csv'));

    if (!csvFile) {
      onUploadError('Please upload a CSV file');
      return;
    }

    processFile(csvFile);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const downloadSampleCSV = () => {
    const sampleData = [
      'order_date,customer_id,revenue',
      '2024-01-15,cust_001,29.99',
      '2024-01-16,cust_002,45.50',
      '2024-01-18,cust_001,19.99',
      '2024-02-12,cust_003,89.00',
      '2024-02-14,cust_002,35.25',
      '2024-03-05,cust_004,125.00',
      '2024-03-10,cust_001,55.75'
    ].join('\\n');

    const blob = new Blob([sampleData], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample-transactions.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mb-8">
      <div
        className={`
          border-2 border-dashed rounded-lg p-8 text-center transition-colors
          ${isDragOver ? 'border-primary bg-blue-50' : 'border-gray-300 hover:border-gray-400'}
          ${isLoading ? 'opacity-50 pointer-events-none' : 'cursor-pointer'}
        `}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => document.getElementById('file-input')?.click()}
      >
        <input
          id="file-input"
          type="file"
          accept=".csv"
          onChange={handleFileSelect}
          className="hidden"
          disabled={isLoading}
        />

        {isLoading ? (
          <div className="flex flex-col items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mb-4"></div>
            <p className="text-gray-600">Processing your data...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center mb-4">
              {isDragOver ? (
                <FileSpreadsheet className="w-8 h-8 text-primary" />
              ) : (
                <Upload className="w-8 h-8 text-gray-400" />
              )}
            </div>

            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Upload Your Transaction Data
            </h3>
            <p className="text-gray-600 mb-4">
              Drag and drop your CSV file here, or click to browse
            </p>

            <div className="flex items-center text-sm text-gray-500 mb-4">
              <AlertCircle className="w-4 h-4 mr-1" />
              Required columns: order_date, customer_id, revenue
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                downloadSampleCSV();
              }}
              className="text-primary hover:text-blue-700 text-sm underline"
            >
              Download sample CSV file
            </button>
          </div>
        )}
      </div>
    </div>
  );
};