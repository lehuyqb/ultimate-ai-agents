import React, { useState } from 'react';
import { Play, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import { orchestrateApi } from '../services/api';

interface CreateRunProps {
  onRunCreated: (runId: string) => void;
}

interface FormData {
  goal: string;
  budgetUSD: number;
  maxDepth: number;
  maxChildren: number;
}

export const CreateRun: React.FC<CreateRunProps> = ({ onRunCreated }) => {
  const [formData, setFormData] = useState<FormData>({
    goal: '',
    budgetUSD: 2.00,
    maxDepth: 3,
    maxChildren: 5,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus('idle');
    setErrorMessage('');

    try {
      const response = await orchestrateApi.createRun(formData);
      setSubmitStatus('success');
      onRunCreated(response.runId);
      
      // Reset form after successful submission
      setTimeout(() => {
        setFormData({
          goal: '',
          budgetUSD: 2.00,
          maxDepth: 3,
          maxChildren: 5,
        });
        setSubmitStatus('idle');
      }, 2000);
    } catch (error) {
      setSubmitStatus('error');
      setErrorMessage(error instanceof Error ? error.message : 'Failed to create run');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field: keyof FormData, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Create New Orchestration Run</h2>
          <p className="text-sm text-gray-600 mt-1">
            Define a goal and configure parameters for your AI agent orchestration
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Goal Input */}
          <div>
            <label htmlFor="goal" className="block text-sm font-medium text-gray-700 mb-2">
              Goal *
            </label>
            <textarea
              id="goal"
              value={formData.goal}
              onChange={(e) => handleInputChange('goal', e.target.value)}
              placeholder="Describe what you want the AI agents to accomplish..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              rows={4}
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              Be specific about your objective. The AI will generate a plan to achieve this goal.
            </p>
          </div>

          {/* Configuration Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Budget */}
            <div>
              <label htmlFor="budgetUSD" className="block text-sm font-medium text-gray-700 mb-2">
                Budget (USD)
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <span className="text-gray-500 text-sm">$</span>
                </div>
                <input
                  type="number"
                  id="budgetUSD"
                  value={formData.budgetUSD}
                  onChange={(e) => handleInputChange('budgetUSD', parseFloat(e.target.value) || 0)}
                  min="0.50"
                  max="50.00"
                  step="0.01"
                  className="w-full pl-7 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            </div>

            {/* Max Depth */}
            <div>
              <label htmlFor="maxDepth" className="block text-sm font-medium text-gray-700 mb-2">
                Max Depth
              </label>
              <input
                type="number"
                id="maxDepth"
                value={formData.maxDepth}
                onChange={(e) => handleInputChange('maxDepth', parseInt(e.target.value) || 1)}
                min="1"
                max="5"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>

            {/* Max Children */}
            <div>
              <label htmlFor="maxChildren" className="block text-sm font-medium text-gray-700 mb-2">
                Max Children
              </label>
              <input
                type="number"
                id="maxChildren"
                value={formData.maxChildren}
                onChange={(e) => handleInputChange('maxChildren', parseInt(e.target.value) || 1)}
                min="1"
                max="10"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
          </div>

          {/* Status Messages */}
          {submitStatus === 'success' && (
            <div className="flex items-center space-x-2 p-3 bg-green-50 border border-green-200 rounded-md">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <span className="text-sm text-green-700">Run created successfully! Redirecting to status view...</span>
            </div>
          )}

          {submitStatus === 'error' && (
            <div className="flex items-center space-x-2 p-3 bg-red-50 border border-red-200 rounded-md">
              <AlertCircle className="h-5 w-5 text-red-500" />
              <span className="text-sm text-red-700">{errorMessage}</span>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting || !formData.goal.trim()}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating Run...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Create Run
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Help Section */}
      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-sm font-medium text-blue-900 mb-2">How it works:</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• The AI will analyze your goal and generate a detailed execution plan</li>
          <li>• Tasks will be scheduled and executed by specialized AI agents</li>
          <li>• You can monitor progress in real-time and view results when complete</li>
          <li>• Budget and depth limits help control execution scope and costs</li>
        </ul>
      </div>
    </div>
  );
};