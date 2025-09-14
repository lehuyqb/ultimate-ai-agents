import React from 'react';
import { X, Copy, CheckCircle, XCircle, Clock, Loader2 } from 'lucide-react';

interface TaskResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: {
    id: string;
    type: string;
    description: string;
    status: string;
    tools?: string[];
    result?: {
      ok: boolean;
      cost: number;
      tokens: number;
      startedAt: string;
      finishedAt?: string;
      error?: string;
    };
  };
  taskResult?: any;
}

export const TaskResultModal: React.FC<TaskResultModalProps> = ({ 
  isOpen, 
  onClose, 
  task, 
  taskResult 
}) => {
  const [copied, setCopied] = React.useState(false);

  if (!isOpen) return null;

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  const formatResult = (result: any): string => {
    if (typeof result === 'string') {
      return result;
    }
    if (typeof result === 'object' && result !== null) {
      return JSON.stringify(result, null, 2);
    }
    return String(result);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'FAILED':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'RUNNING':
        return <Loader2 className="h-5 w-5 text-blue-500 animate-spin" />;
      default:
        return <Clock className="h-5 w-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'FAILED':
        return 'bg-red-100 text-red-800';
      case 'RUNNING':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDuration = (startedAt: string, finishedAt?: string) => {
    const start = new Date(startedAt);
    const end = finishedAt ? new Date(finishedAt) : new Date();
    const diffMs = end.getTime() - start.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffSecs = Math.floor((diffMs % 60000) / 1000);
    return `${diffMins}m ${diffSecs}s`;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            {getStatusIcon(task.status)}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 capitalize">
                {task.type} Task Result
              </h2>
              <p className="text-sm text-gray-600">Task ID: {task.id}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${getStatusColor(task.status)}`}>
              {task.status}
            </span>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 rounded-md hover:bg-gray-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
          <div className="space-y-6">
            {/* Task Description */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Description</h3>
              <p className="text-gray-600">{task.description}</p>
            </div>

            {/* Task Tools */}
            {task.tools && task.tools.length > 0 && (
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Tools</h3>
                <div className="flex flex-wrap gap-2">
                  {task.tools.map((tool, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-blue-100 text-blue-800"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Task Execution Details */}
            {task.result && (
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 mb-3">Execution Details</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="font-medium text-gray-700">Cost:</span>
                    <span className="ml-2 text-gray-600">${task.result.cost.toFixed(3)}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Tokens:</span>
                    <span className="ml-2 text-gray-600">{task.result.tokens.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Duration:</span>
                    <span className="ml-2 text-gray-600">
                      {formatDuration(task.result.startedAt, task.result.finishedAt)}
                    </span>
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Status:</span>
                    <span className={`ml-2 ${task.result.ok ? 'text-green-600' : 'text-red-600'}`}>
                      {task.result.ok ? 'Success' : 'Failed'}
                    </span>
                  </div>
                </div>
                <div className="mt-3 text-sm">
                  <div>
                    <span className="font-medium text-gray-700">Started:</span>
                    <span className="ml-2 text-gray-600">
                      {new Date(task.result.startedAt).toLocaleString()}
                    </span>
                  </div>
                  {task.result.finishedAt && (
                    <div>
                      <span className="font-medium text-gray-700">Finished:</span>
                      <span className="ml-2 text-gray-600">
                        {new Date(task.result.finishedAt).toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Task Result */}
            {taskResult !== undefined && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-medium text-gray-900">Task Result</h3>
                  <button
                    onClick={() => handleCopy(formatResult(taskResult))}
                    className="inline-flex items-center px-3 py-1 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                  >
                    {copied ? (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2 text-green-500" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 mr-2" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
                <div className="bg-gray-900 rounded-lg p-4 overflow-auto">
                  <pre className="text-green-400 text-sm whitespace-pre-wrap font-mono">
                    {formatResult(taskResult)}
                  </pre>
                </div>
              </div>
            )}

            {/* Error Display */}
            {task.result?.error && (
              <div>
                <h3 className="text-lg font-medium text-red-900 mb-3">Error Details</h3>
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <pre className="text-red-800 text-sm whitespace-pre-wrap font-mono">
                    {task.result.error}
                  </pre>
                </div>
              </div>
            )}

            {/* No Result Message */}
            {taskResult === undefined && !task.result?.error && (
              <div className="text-center py-8">
                <div className="text-gray-400 mb-4">
                  <Clock className="h-12 w-12 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Result Available</h3>
                  <p className="text-gray-600">
                    This task has not produced a result yet or the result is not available.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end p-6 border-t border-gray-200">
          <button
            onClick={onClose}
            className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
