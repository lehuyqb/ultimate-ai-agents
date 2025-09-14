import React from 'react';
import { X, User, Target, DollarSign, Clock, Layers, ArrowRight, Wrench } from 'lucide-react';

interface Task {
  id: string;
  type: string;
  description: string;
  tools: string[];
  budgetUSD: number;
  deps: string[];
  payload?: any;
  inputSchema?: any;
  outputSchema?: any;
  retryPolicy?: any;
  timeoutSec?: number;
  priority?: number;
  depth?: number;
}

interface TaskDetailsModalProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
}

export const TaskDetailsModal: React.FC<TaskDetailsModalProps> = ({ task, isOpen, onClose }) => {
  if (!isOpen || !task) return null;

  const getTaskTypeIcon = (type: string) => {
    switch (type) {
      case 'researcher':
        return <User className="w-5 h-5 text-blue-500" />;
      case 'writer':
        return <Target className="w-5 h-5 text-green-500" />;
      case 'critic':
        return <Target className="w-5 h-5 text-red-500" />;
      case 'marketer':
        return <Target className="w-5 h-5 text-yellow-500" />;
      case 'project_manager':
        return <Layers className="w-5 h-5 text-purple-500" />;
      case 'engineer':
        return <Wrench className="w-5 h-5 text-orange-500" />;
      case 'designer':
        return <Target className="w-5 h-5 text-pink-500" />;
      case 'analyst':
        return <Target className="w-5 h-5 text-cyan-500" />;
      default:
        return <Target className="w-5 h-5 text-gray-500" />;
    }
  };

  const getTaskTypeColor = (type: string) => {
    switch (type) {
      case 'researcher':
        return 'bg-blue-100 text-blue-800';
      case 'writer':
        return 'bg-green-100 text-green-800';
      case 'critic':
        return 'bg-red-100 text-red-800';
      case 'marketer':
        return 'bg-yellow-100 text-yellow-800';
      case 'project_manager':
        return 'bg-purple-100 text-purple-800';
      case 'engineer':
        return 'bg-orange-100 text-orange-800';
      case 'designer':
        return 'bg-pink-100 text-pink-800';
      case 'analyst':
        return 'bg-cyan-100 text-cyan-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatTaskType = (type: string) => {
    return type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            {getTaskTypeIcon(task.type)}
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Task Details
              </h2>
              <p className="text-sm text-gray-500">ID: {task.id}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          <div className="space-y-6">
            {/* Basic Information */}
            <div>
              <h3 className="text-sm font-medium text-gray-900 mb-3">Basic Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Type</label>
                  <div className="mt-1">
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getTaskTypeColor(task.type)}`}>
                      {formatTaskType(task.type)}
                    </span>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Budget</label>
                  <div className="mt-1 flex items-center space-x-1">
                    <DollarSign className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-900">${task.budgetUSD}</span>
                  </div>
                </div>
                {task.priority !== undefined && (
                  <div>
                    <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Priority</label>
                    <div className="mt-1 text-sm text-gray-900">{task.priority}</div>
                  </div>
                )}
                {task.depth !== undefined && (
                  <div>
                    <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Depth</label>
                    <div className="mt-1 flex items-center space-x-1">
                      <Layers className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-900">{task.depth}</span>
                    </div>
                  </div>
                )}
                {task.timeoutSec && (
                  <div>
                    <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Timeout</label>
                    <div className="mt-1 flex items-center space-x-1">
                      <Clock className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-900">{task.timeoutSec}s</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Description</label>
              <div className="mt-1 p-3 bg-gray-50 rounded-md">
                <p className="text-sm text-gray-900">{task.description}</p>
              </div>
            </div>

            {/* Tools */}
            {task.tools && task.tools.length > 0 && (
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Tools</label>
                <div className="mt-1 flex flex-wrap gap-2">
                  {task.tools.map((tool, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 text-sm bg-blue-100 text-blue-800 rounded-full"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Dependencies */}
            {task.deps && task.deps.length > 0 && (
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Dependencies</label>
                <div className="mt-1 flex items-center space-x-2">
                  <ArrowRight className="w-4 h-4 text-gray-400" />
                  <div className="flex flex-wrap gap-1">
                    {task.deps.map((dep, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded"
                      >
                        {dep}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Payload */}
            {task.payload && (
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Payload</label>
                <div className="mt-1">
                  <pre className="p-3 bg-gray-50 rounded-md text-xs overflow-x-auto">
                    {JSON.stringify(task.payload, null, 2)}
                  </pre>
                </div>
              </div>
            )}

            {/* Input Schema */}
            {task.inputSchema && (
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Input Schema</label>
                <div className="mt-1">
                  <pre className="p-3 bg-gray-50 rounded-md text-xs overflow-x-auto">
                    {JSON.stringify(task.inputSchema, null, 2)}
                  </pre>
                </div>
              </div>
            )}

            {/* Output Schema */}
            {task.outputSchema && (
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Output Schema</label>
                <div className="mt-1">
                  <pre className="p-3 bg-gray-50 rounded-md text-xs overflow-x-auto">
                    {JSON.stringify(task.outputSchema, null, 2)}
                  </pre>
                </div>
              </div>
            )}

            {/* Retry Policy */}
            {task.retryPolicy && (
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Retry Policy</label>
                <div className="mt-1">
                  <pre className="p-3 bg-gray-50 rounded-md text-xs overflow-x-auto">
                    {JSON.stringify(task.retryPolicy, null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end p-6 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
