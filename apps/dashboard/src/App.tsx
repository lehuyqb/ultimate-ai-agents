import React from 'react';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { BarChart3 } from 'lucide-react';

function App() {
  return (
    <Layout>
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <BarChart3 className="h-8 w-8 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">Ultimate AI Agents Dashboard</h1>
            </div>
            <div className="text-sm text-gray-500">
              Orchestrate and monitor AI agent runs
            </div>
          </div>
        </div>

        {/* Main Dashboard */}
        <div className="flex-1 overflow-hidden">
          <Dashboard />
        </div>
      </div>
    </Layout>
  );
}

export default App;