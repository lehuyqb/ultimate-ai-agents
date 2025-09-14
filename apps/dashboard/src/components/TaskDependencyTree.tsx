import React, { useState } from 'react';
import { 
  ChevronRight, 
  ChevronDown, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Loader2,
  AlertTriangle,
  GitBranch,
  GitCommit,
  ArrowRight
} from 'lucide-react';
import { TaskDetails } from '../services/api';

interface TaskNode {
  task: TaskDetails;
  children: TaskNode[];
  level: number;
}

interface TaskDependencyTreeProps {
  tasks: TaskDetails[];
  onTaskSelect?: (task: TaskDetails) => void;
  selectedTaskId?: string;
}

export const TaskDependencyTree: React.FC<TaskDependencyTreeProps> = ({ 
  tasks, 
  onTaskSelect,
  selectedTaskId 
}) => {
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());

  // Build the dependency tree
  const buildTree = (): TaskNode[] => {
    const taskMap = new Map<string, TaskDetails>();
    const childrenMap = new Map<string, string[]>();
    
    // Create task map and build children relationships
    tasks.forEach(task => {
      taskMap.set(task.id, task);
      childrenMap.set(task.id, []);
    });

    // Build parent-child relationships
    tasks.forEach(task => {
      task.deps.forEach(depId => {
        const children = childrenMap.get(depId) || [];
        children.push(task.id);
        childrenMap.set(depId, children);
      });
    });

    // Find root nodes (tasks with no dependencies)
    const rootTaskIds = tasks.filter(task => task.deps.length === 0).map(task => task.id);

    // Recursively build tree nodes
    const buildNode = (taskId: string, level: number): TaskNode => {
      const task = taskMap.get(taskId)!;
      const children = (childrenMap.get(taskId) || []).map(childId => buildNode(childId, level + 1));
      
      return {
        task,
        children,
        level
      };
    };

    return rootTaskIds.map(rootId => buildNode(rootId, 0));
  };

  const toggleNode = (taskId: string) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(taskId)) {
      newExpanded.delete(taskId);
    } else {
      newExpanded.add(taskId);
    }
    setExpandedNodes(newExpanded);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'FAILED':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'RUNNING':
        return <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />;
      case 'PENDING':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'FAILED':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'RUNNING':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const renderNode = (node: TaskNode): React.ReactNode => {
    const { task, children, level } = node;
    const isExpanded = expandedNodes.has(task.id);
    const hasChildren = children.length > 0;
    const isSelected = selectedTaskId === task.id;

    return (
      <div key={task.id} className="select-none">
        {/* Node */}
        <div 
          className={`
            flex items-center space-x-2 p-3 rounded-lg border transition-all duration-200
            ${isSelected ? 'bg-blue-50 border-blue-300 shadow-sm' : 'bg-white border-gray-200 hover:border-gray-300 hover:shadow-sm'}
            ${level > 0 ? 'ml-6' : ''}
          `}
          style={{ marginLeft: `${level * 24}px` }}
        >
          {/* Expand/Collapse Button */}
          {hasChildren ? (
            <button
              onClick={() => toggleNode(task.id)}
              className="p-1 hover:bg-gray-100 rounded transition-colors"
            >
              {isExpanded ? (
                <ChevronDown className="h-4 w-4 text-gray-500" />
              ) : (
                <ChevronRight className="h-4 w-4 text-gray-500" />
              )}
            </button>
          ) : (
            <div className="w-6 h-6 flex items-center justify-center">
              <div className="w-2 h-2 bg-gray-300 rounded-full"></div>
            </div>
          )}

          {/* Status Icon */}
          {getStatusIcon(task.status)}

          {/* Task Info */}
          <div 
            className="flex-1 cursor-pointer"
            onClick={() => onTaskSelect?.(task)}
          >
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2">
                <span className="font-medium text-gray-900 capitalize">{task.type}</span>
                <span className={`px-2 py-1 text-xs font-medium rounded-full border ${getStatusColor(task.status)}`}>
                  {task.status}
                </span>
              </div>
              {task.deps.length > 0 && (
                <div className="flex items-center space-x-1 text-xs text-gray-500">
                  <GitBranch className="h-3 w-3" />
                  <span>{task.deps.length} dep{task.deps.length > 1 ? 's' : ''}</span>
                </div>
              )}
            </div>
            <p className="text-sm text-gray-600 mt-1">{task.description}</p>
            
            {/* Task Metrics */}
            {task.result && (
              <div className="mt-2 flex items-center space-x-4 text-xs text-gray-500">
                <span>Cost: ${task.result.cost.toFixed(3)}</span>
                <span>Tokens: {task.result.tokens.toLocaleString()}</span>
                {task.result.finishedAt && task.result.startedAt && (
                  <span>Duration: {Math.round((new Date(task.result.finishedAt).getTime() - new Date(task.result.startedAt).getTime()) / 1000)}s</span>
                )}
              </div>
            )}
          </div>

          {/* Dependencies Indicator */}
          {task.deps.length > 0 && (
            <div className="flex items-center space-x-1 text-xs text-gray-400">
              <ArrowRight className="h-3 w-3" />
              <span>{task.deps.length}</span>
            </div>
          )}
        </div>

        {/* Children */}
        {hasChildren && isExpanded && (
          <div className="mt-2 space-y-2">
            {children.map(child => renderNode(child))}
          </div>
        )}
      </div>
    );
  };

  const tree = buildTree();

  if (tree.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <GitCommit className="h-12 w-12 mx-auto mb-4 text-gray-300" />
        <p>No tasks found</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Tree Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Task Dependency Tree</h3>
        <div className="flex items-center space-x-4 text-sm text-gray-500">
          <div className="flex items-center space-x-2">
            <CheckCircle className="h-4 w-4 text-green-500" />
            <span>Completed</span>
          </div>
          <div className="flex items-center space-x-2">
            <Clock className="h-4 w-4 text-yellow-500" />
            <span>Pending</span>
          </div>
          <div className="flex items-center space-x-2">
            <Loader2 className="h-4 w-4 text-blue-500" />
            <span>Running</span>
          </div>
          <div className="flex items-center space-x-2">
            <XCircle className="h-4 w-4 text-red-500" />
            <span>Failed</span>
          </div>
        </div>
      </div>

      {/* Tree Content */}
      <div className="space-y-2">
        {tree.map(node => renderNode(node))}
      </div>

      {/* Tree Summary */}
      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div className="text-center">
            <div className="text-lg font-semibold text-gray-900">{tasks.length}</div>
            <div className="text-gray-600">Total Tasks</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-green-600">
              {tasks.filter(t => t.status === 'COMPLETED').length}
            </div>
            <div className="text-gray-600">Completed</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-blue-600">
              {tasks.filter(t => t.status === 'RUNNING').length}
            </div>
            <div className="text-gray-600">Running</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-red-600">
              {tasks.filter(t => t.status === 'FAILED').length}
            </div>
            <div className="text-gray-600">Failed</div>
          </div>
        </div>
      </div>
    </div>
  );
};
