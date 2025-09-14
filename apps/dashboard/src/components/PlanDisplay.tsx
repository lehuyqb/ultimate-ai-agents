import React, { useState } from 'react';
import { 
  CheckCircle, 
  Clock, 
  User, 
  Target, 
  ArrowRight, 
  Eye,
  Calendar,
  DollarSign,
  Layers,
  Zap
} from 'lucide-react';

interface Task {
  id: string;
  type: string;
  description: string;
  tools: string[];
  budgetUSD: number;
  deps: string[];
  payload?: any;
}

interface Plan {
  summary: string;
  plan: Task[];
  executionConfig: {
    globalBudgetUSD: number;
    maxDepth: number;
    maxChildren: number;
  };
  conversationHints?: string[];
  agentPrompts?: any[];
}

interface PlanDisplayProps {
  plan: Plan;
  onTaskClick?: (task: Task) => void;
}

export const PlanDisplay: React.FC<PlanDisplayProps> = ({ plan, onTaskClick }) => {
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set());

  const toggleTaskExpansion = (taskId: string) => {
    const newExpanded = new Set(expandedTasks);
    if (newExpanded.has(taskId)) {
      newExpanded.delete(taskId);
    } else {
      newExpanded.add(taskId);
    }
    setExpandedTasks(newExpanded);
  };

  const getTaskTypeIcon = (type: string) => {
    switch (type) {
      case 'researcher':
        return <User className="w-4 h-4 text-blue-500" />;
      case 'writer':
        return <Target className="w-4 h-4 text-green-500" />;
      case 'critic':
        return <CheckCircle className="w-4 h-4 text-red-500" />;
      case 'marketer':
        return <Zap className="w-4 h-4 text-yellow-500" />;
      case 'project_manager':
        return <Layers className="w-4 h-4 text-purple-500" />;
      case 'engineer':
        return <Target className="w-4 h-4 text-orange-500" />;
      case 'designer':
        return <Target className="w-4 h-4 text-pink-500" />;
      case 'analyst':
        return <Target className="w-4 h-4 text-cyan-500" />;
      default:
        return <Target className="w-4 h-4 text-gray-500" />;
    }
  };

  const getTaskTypeColor = (type: string) => {
    switch (type) {
      case 'researcher':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'writer':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'critic':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'marketer':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'project_manager':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'engineer':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'designer':
        return 'bg-pink-100 text-pink-800 border-pink-200';
      case 'analyst':
        return 'bg-cyan-100 text-cyan-800 border-cyan-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatTaskType = (type: string) => {
    return type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-4">
      {/* Plan Header */}
      <div className="border-b border-gray-200 pb-3">
        <div className="flex items-center space-x-2 mb-2">
          <Target className="w-5 h-5 text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-900">Execution Plan</h3>
        </div>
        <p className="text-sm text-gray-600 mb-3">{plan.summary}</p>
        
        {/* Plan Stats */}
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div className="flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-gray-400" />
            <span className="text-gray-600">{plan.plan.length} tasks</span>
          </div>
          <div className="flex items-center space-x-2">
            <DollarSign className="w-4 h-4 text-gray-400" />
            <span className="text-gray-600">${plan.executionConfig.globalBudgetUSD}</span>
          </div>
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-gray-400" />
            <span className="text-gray-600">Depth: {plan.executionConfig.maxDepth}</span>
          </div>
        </div>
      </div>

      {/* Tasks List */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-gray-700 flex items-center space-x-2">
          <Clock className="w-4 h-4" />
          <span>Tasks ({plan.plan.length})</span>
        </h4>
        
        <div className="space-y-2">
          {plan.plan.map((task, index) => (
            <div
              key={task.id}
              className="border border-gray-200 rounded-lg p-3 hover:border-gray-300 transition-colors cursor-pointer"
              onClick={() => onTaskClick?.(task)}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3 flex-1">
                  <div className="flex-shrink-0 mt-0.5">
                    {getTaskTypeIcon(task.type)}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="text-sm font-medium text-gray-900">
                        Task {index + 1}
                      </span>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full border ${getTaskTypeColor(task.type)}`}>
                        {formatTaskType(task.type)}
                      </span>
                      <span className="text-xs text-gray-500">
                        ${task.budgetUSD}
                      </span>
                    </div>
                    
                    <p className="text-sm text-gray-700 mb-2 line-clamp-2">
                      {task.description}
                    </p>
                    
                    {task.tools && task.tools.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-2">
                        {task.tools.map((tool, toolIndex) => (
                          <span
                            key={toolIndex}
                            className="px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded"
                          >
                            {tool}
                          </span>
                        ))}
                      </div>
                    )}
                    
                    {task.deps && task.deps.length > 0 && (
                      <div className="flex items-center space-x-1 text-xs text-gray-500">
                        <ArrowRight className="w-3 h-3" />
                        <span>Depends on: {task.deps.join(', ')}</span>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 ml-3">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleTaskExpansion(task.id);
                    }}
                    className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              {expandedTasks.has(task.id) && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <div className="text-xs text-gray-600 space-y-1">
                    <div><strong>ID:</strong> {task.id}</div>
                    {task.payload && (
                      <div>
                        <strong>Payload:</strong>
                        <pre className="mt-1 p-2 bg-gray-50 rounded text-xs overflow-x-auto">
                          {JSON.stringify(task.payload, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Conversation Hints */}
      {plan.conversationHints && plan.conversationHints.length > 0 && (
        <div className="border-t border-gray-200 pt-3">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Conversation Hints</h4>
          <div className="space-y-1">
            {plan.conversationHints.map((hint, index) => (
              <div key={index} className="text-xs text-gray-600 bg-blue-50 p-2 rounded">
                {hint}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
