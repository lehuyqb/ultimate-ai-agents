import React, { useState } from 'react';
import { 
  X, 
  Play, 
  DollarSign, 
  Settings, 
  AlertCircle,
  Loader2,
  Info
} from 'lucide-react';
import { orchestrateApi } from '../services/api';

interface CreateRunModalProps {
  onClose: () => void;
  onRunCreated: (runId: string) => void;
}

export const CreateRunModal: React.FC<CreateRunModalProps> = ({ onClose, onRunCreated }) => {
  const [formData, setFormData] = useState({
    goal: '',
    budgetUSD: 2.00,
    maxDepth: 3,
    maxChildren: 5,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.goal.trim()) {
      setError('Please enter a goal for the run');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await orchestrateApi.createRun({
        goal: formData.goal.trim(),
        budgetUSD: formData.budgetUSD,
        maxDepth: formData.maxDepth,
        maxChildren: formData.maxChildren,
      });

      onRunCreated(response.runId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create run');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Play className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Create New Run</h2>
              <p className="text-sm text-gray-600">Start a new AI agent orchestration</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        {/* Form */}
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
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              rows={4}
              required
            />
            <p className="mt-1 text-xs text-gray-500">
              Be specific about what you want to achieve. The AI agents will break this down into tasks.
            </p>
          </div>

          {/* Budget */}
          <div>
            <label htmlFor="budget" className="block text-sm font-medium text-gray-700 mb-2">
              <DollarSign className="inline h-4 w-4 mr-1" />
              Budget (USD)
            </label>
            <div className="relative">
              <input
                type="number"
                id="budget"
                value={formData.budgetUSD}
                onChange={(e) => handleInputChange('budgetUSD', parseFloat(e.target.value) || 0)}
                min="0.50"
                max="50.00"
                step="0.01"
                className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            </div>
            <p className="mt-1 text-xs text-gray-500">
              Maximum cost for this run. Individual tasks will be allocated portions of this budget.
            </p>
          </div>

          {/* Advanced Settings */}
          <div className="border-t border-gray-200 pt-6">
            <div className="flex items-center space-x-2 mb-4">
              <Settings className="h-5 w-5 text-gray-500" />
              <h3 className="text-lg font-medium text-gray-900">Advanced Settings</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Max Depth */}
              <div>
                <label htmlFor="maxDepth" className="block text-sm font-medium text-gray-700 mb-2">
                  Maximum Depth
                </label>
                <input
                  type="number"
                  id="maxDepth"
                  value={formData.maxDepth}
                  onChange={(e) => handleInputChange('maxDepth', parseInt(e.target.value) || 1)}
                  min="1"
                  max="5"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Maximum levels of task dependencies (1-5)
                </p>
              </div>

              {/* Max Children */}
              <div>
                <label htmlFor="maxChildren" className="block text-sm font-medium text-gray-700 mb-2">
                  Maximum Children per Level
                </label>
                <input
                  type="number"
                  id="maxChildren"
                  value={formData.maxChildren}
                  onChange={(e) => handleInputChange('maxChildren', parseInt(e.target.value) || 1)}
                  min="1"
                  max="10"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Maximum tasks that can depend on a single task (1-10)
                </p>
              </div>
            </div>
          </div>

          {/* Info Box */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <Info className="h-5 w-5 text-blue-600 mt-0.5" />
              <div className="text-sm text-blue-800">
                <p className="font-medium mb-1">How it works:</p>
                <ul className="space-y-1 text-xs">
                  <li>• The AI planner will break down your goal into specific tasks</li>
                  <li>• Tasks will be executed by specialized AI agents (researcher, writer, critic)</li>
                  <li>• You can monitor progress in real-time and view detailed results</li>
                  <li>• The system will automatically handle task dependencies and scheduling</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center space-x-3">
                <AlertCircle className="h-5 w-5 text-red-600" />
                <p className="text-sm text-red-800">{error}</p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end space-x-3 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !formData.goal.trim()}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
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
    </div>
  );
};
