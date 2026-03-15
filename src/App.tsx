import { useState } from 'react';
import { FileUpload } from './components/FileUpload';
import { ChartContainer } from './components/ChartContainer';
import type { TransactionData, CohortData } from './types';

function App() {
  const [transactionData, setTransactionData] = useState<TransactionData[]>([]);
  const [cohortData, setCohortData] = useState<CohortData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDataUpload = (data: TransactionData[], cohorts: CohortData) => {
    setTransactionData(data);
    setCohortData(cohorts);
    setError(null);
  };

  const handleUploadStart = () => {
    setIsLoading(true);
    setError(null);
  };

  const handleUploadError = (errorMessage: string) => {
    setError(errorMessage);
    setIsLoading(false);
  };

  const handleUploadComplete = () => {
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <header className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            RetailCohort
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Transform your transaction data into actionable retention insights in seconds.
            Upload your CSV and see beautiful cohort analysis charts instantly.
          </p>
        </header>

        {error && (
          <div className="mb-8 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
            <h3 className="font-semibold mb-2">Error Processing Data</h3>
            <p>{error}</p>
          </div>
        )}

        <FileUpload
          onDataUpload={handleDataUpload}
          onUploadStart={handleUploadStart}
          onUploadError={handleUploadError}
          onUploadComplete={handleUploadComplete}
          isLoading={isLoading}
        />

        {cohortData && (
          <ChartContainer cohortData={cohortData} />
        )}

        {transactionData.length === 0 && !isLoading && (
          <div className="mt-12 text-center">
            <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="p-6 bg-white rounded-lg shadow-sm border">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4 mx-auto">
                  <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Retention Heatmap</h3>
                <p className="text-gray-600 text-sm">See which customer cohorts stay engaged month after month</p>
              </div>

              <div className="p-6 bg-white rounded-lg shadow-sm border">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4 mx-auto">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">LTV Progression</h3>
                <p className="text-gray-600 text-sm">Track how customer lifetime value grows over time</p>
              </div>

              <div className="p-6 bg-white rounded-lg shadow-sm border">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4 mx-auto">
                  <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Revenue Cohorts</h3>
                <p className="text-gray-600 text-sm">Identify your highest-value acquisition periods</p>
              </div>
            </div>

            <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg max-w-2xl mx-auto">
              <p className="text-blue-800 text-sm">
                <strong>CSV Format:</strong> Your file should have columns: <code className="bg-blue-100 px-1 rounded">order_date</code>, <code className="bg-blue-100 px-1 rounded">customer_id</code>, <code className="bg-blue-100 px-1 rounded">revenue</code>
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;