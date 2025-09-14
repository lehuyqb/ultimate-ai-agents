import React, { useState, useEffect } from 'react';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  Loader2, 
  RefreshCw,
  Eye,
  Download,
  AlertTriangle,
  Wifi,
  WifiOff,
  Trash2,
  ArrowLeft
} from 'lucide-react';
import { orchestrateApi, RunDetails, TaskDetails, RunResult } from '../services/api';
import { webSocketService } from '../services/websocket';
import { ResultsView } from './ResultsView';
import { TaskResultModal } from './TaskResultModal';

interface RunDetailsPanelProps {
  runId: string;
  onRunDeleted: () => void;
}

export const RunDetailsPanel: React.FC<RunDetailsPanelProps> = ({ runId, onRunDeleted }) => {
  const [selectedRun, setSelectedRun] = useState<RunDetails | null>(null);
  const [tasks, setTasks] = useState<TaskDetails[]>([]);
  const [results, setResults] = useState<RunResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [wsConnected, setWsConnected] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskDetails | null>(null);
  const [showTaskModal, setShowTaskModal] = useState(false);

  // Fetch run details
  const fetchRunDetails = async (id: string) => {
    try {
      setLoading(true);
      setError(null);
      
      const [statusResponse, tasksResponse] = await Promise.all([
        orchestrateApi.getRunStatus(id),
        orchestrateApi.getRunTasks(id)
      ]);

      // Get run details from all runs
      const allRunsResponse = await orchestrateApi.getAllRuns();
      const runDetails = allRunsResponse.runs.find(run => run.id === id);
      
      if (runDetails) {
        setSelectedRun(runDetails);
        setTasks(tasksResponse.tasks);
        
        // Fetch results if completed
        if (runDetails.status === 'COMPLETED') {
          try {
            const resultsResponse = await orchestrateApi.getRunResults(id);
            setResults(resultsResponse);
          } catch (err) {
            console.warn('Could not fetch results:', err);
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch run details');
    } finally {
      setLoading(false);
    }
  };

  // WebSocket connection and real-time updates
  useEffect(() => {
    // Connect to WebSocket
    webSocketService.connect();
    setWsConnected(webSocketService.getConnectionStatus());

    // Set up event listeners
    const handleRunStatus = (data: { runId: string; status: string; message: string }) => {
      if (data.runId === runId && selectedRun) {
        setSelectedRun(prev => prev ? { ...prev, status: data.status } : null);
      }
    };

    const handleTaskUpdate = (data: { runId: string; taskId: string; status: string; result?: any }) => {
      if (data.runId === runId) {
        setTasks(prev => prev.map(task => 
          task.id === data.taskId 
            ? { ...task, status: data.status, result: data.result || task.result }
            : task
        ));
      }
    };

    const handleRunCompleted = (data: { runId: string; finalOutput?: string; metadata?: any }) => {
      if (data.runId === runId) {
        setResults(prev => prev ? { ...prev, finalOutput: data.finalOutput } : null);
        fetchRunDetails(runId);
      }
    };

    const handleRunFailed = (data: { runId: string; error: string }) => {
      if (data.runId === runId) {
        setError(data.error);
      }
    };

    webSocketService.on('run:status', handleRunStatus);
    webSocketService.on('run:task:update', handleTaskUpdate);
    webSocketService.on('run:completed', handleRunCompleted);
    webSocketService.on('run:failed', handleRunFailed);

    // Subscribe to run updates
    if (runId) {
      webSocketService.subscribeToRun(runId);
    }

    return () => {
      if (runId) {
        webSocketService.unsubscribeFromRun(runId);
      }
      webSocketService.off('run:status', handleRunStatus);
      webSocketService.off('run:task:update', handleTaskUpdate);
      webSocketService.off('run:completed', handleRunCompleted);
      webSocketService.off('run:failed', handleRunFailed);
    };
  }, [runId]);

  // Fallback polling for running tasks (when WebSocket is not available)
  useEffect(() => {
    if (runId && autoRefresh && !wsConnected) {
      fetchRunDetails(runId);
      
      const interval = setInterval(() => {
        if (selectedRun?.status === 'RUNNING') {
          fetchRunDetails(runId);
        }
      }, 5000); // Slower polling when WebSocket is not available

      return () => clearInterval(interval);
    }
  }, [runId, autoRefresh, selectedRun?.status, wsConnected]);

  // Initial load
  useEffect(() => {
    if (runId) {
      fetchRunDetails(runId);
    }
  }, [runId]);

  // Delete run function
  const handleDeleteRun = async () => {
    if (!runId || !selectedRun) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete run "${selectedRun.id}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setIsDeleting(true);
      setError(null);

      await orchestrateApi.deleteRun(runId);
      onRunDeleted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete run');
    } finally {
      setIsDeleting(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'FAILED':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'RUNNING':
        return <Loader2 className="h-5 w-5 text-blue-500 animate-spin" />;
      case 'PENDING':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      default:
        return <AlertTriangle className="h-5 w-5 text-gray-500" />;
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
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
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

  const handleTaskClick = (task: TaskDetails) => {
    setSelectedTask(task);
    setShowTaskModal(true);
  };

  const getTaskResult = (taskId: string) => {
    if (!results?.taskResults) return undefined;
    const taskResult = results.taskResults.find(([id]) => id === taskId);
    return taskResult ? taskResult[1] : undefined;
  };

  if (loading && !selectedRun) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 text-blue-500 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading run details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-red-900 mb-2">Error Loading Run</h3>
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => runId && fetchRunDetails(runId)}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {getStatusIcon(selectedRun?.status || 'PENDING')}
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                Run {selectedRun?.id}
              </h2>
              <p className="text-sm text-gray-600">{selectedRun?.goal}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(selectedRun?.status || 'PENDING')}`}>
              {selectedRun?.status}
            </span>
            {/* WebSocket Connection Status */}
            <div className="flex items-center space-x-1">
              {wsConnected ? (
                <div title="Real-time updates enabled">
                  <Wifi className="h-4 w-4 text-green-500" />
                </div>
              ) : (
                <div title="Real-time updates disabled">
                  <WifiOff className="h-4 w-4 text-gray-400" />
                </div>
              )}
            </div>
            {selectedRun?.status === 'RUNNING' && (
              <button
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={`p-2 rounded-md ${autoRefresh ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'}`}
                title={autoRefresh ? 'Auto-refresh enabled' : 'Auto-refresh disabled'}
              >
                <RefreshCw className={`h-4 w-4 ${autoRefresh && !wsConnected ? 'animate-spin' : ''}`} />
              </button>
            )}
            {/* View Results Button */}
            {selectedRun?.status === 'COMPLETED' && results && (
              <button
                onClick={() => {
                  const resultsElement = document.getElementById('results-section');
                  resultsElement?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center px-3 py-1 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                title="View run results"
              >
                <Eye className="h-4 w-4 mr-2" />
                View Results
              </button>
            )}
            {/* Delete Run Button */}
            <button
              onClick={handleDeleteRun}
              disabled={isDeleting}
              className="p-2 rounded-md bg-red-100 text-red-600 hover:bg-red-200 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Delete this run"
            >
              {isDeleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        {selectedRun && (
          <div className="p-6 space-y-6">
            {/* Run Overview */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-medium text-gray-900">Run Overview</h3>
              </div>
              <div className="px-6 py-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900">{selectedRun.taskCount}</div>
                    <div className="text-sm text-gray-600">Total Tasks</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{selectedRun.completedTasks}</div>
                    <div className="text-sm text-gray-600">Completed</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">${selectedRun.totalCost.toFixed(2)}</div>
                    <div className="text-sm text-gray-600">Total Cost</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">{selectedRun.totalTokens.toLocaleString()}</div>
                    <div className="text-sm text-gray-600">Tokens Used</div>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium text-gray-700">Started:</span>
                      <span className="ml-2 text-gray-600">
                        {new Date(selectedRun.startedAt).toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Duration:</span>
                      <span className="ml-2 text-gray-600">
                        {formatDuration(selectedRun.startedAt, selectedRun.finishedAt)}
                      </span>
                    </div>
                    {selectedRun.finishedAt && (
                      <div>
                        <span className="font-medium text-gray-700">Finished:</span>
                        <span className="ml-2 text-gray-600">
                          {new Date(selectedRun.finishedAt).toLocaleString()}
                        </span>
                      </div>
                    )}
                    <div>
                      <span className="font-medium text-gray-700">Budget:</span>
                      <span className="ml-2 text-gray-600">${selectedRun.budgetUSD}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Tasks List */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
              <div className="px-6 py-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium text-gray-900">Tasks</h3>
                  <div className="text-sm text-gray-500">
                    {tasks.filter(t => t.status === 'COMPLETED').length} of {tasks.length} completed
                  </div>
                </div>
              </div>
              <div className="divide-y divide-gray-200">
                {tasks.map((task) => (
                  <div 
                    key={task.id} 
                    className={`px-6 py-4 ${task.status === 'COMPLETED' || task.status === 'FAILED' ? 'cursor-pointer hover:bg-gray-50' : ''}`}
                    onClick={() => (task.status === 'COMPLETED' || task.status === 'FAILED') && handleTaskClick(task)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3 flex-1">
                        <div className="flex-shrink-0">
                          {task.status === 'COMPLETED' ? (
                            <CheckCircle className="h-5 w-5 text-green-500" />
                          ) : task.status === 'FAILED' ? (
                            <XCircle className="h-5 w-5 text-red-500" />
                          ) : task.status === 'RUNNING' ? (
                            <Loader2 className="h-5 w-5 text-blue-500 animate-spin" />
                          ) : (
                            <Clock className="h-5 w-5 text-gray-400" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2">
                            <p className="text-sm font-medium text-gray-900 capitalize">
                              {task.type}
                            </p>
                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                              task.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                              task.status === 'FAILED' ? 'bg-red-100 text-red-800' :
                              task.status === 'RUNNING' ? 'bg-blue-100 text-blue-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {task.status}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 mt-1">{task.description}</p>
                          <div className="mt-2 flex items-center space-x-4 text-xs text-gray-500">
                            <span>ID: {task.id}</span>
                            {task.tools && task.tools.length > 0 && (
                              <span>Tools: {task.tools.join(', ')}</span>
                            )}
                            {task.result && (
                              <>
                                <span>Cost: ${task.result.cost.toFixed(3)}</span>
                                <span>Tokens: {task.result.tokens}</span>
                                <span>Duration: {task.result.finishedAt && task.result.startedAt ? 
                                  `${Math.round((new Date(task.result.finishedAt).getTime() - new Date(task.result.startedAt).getTime()) / 1000)}s` : 
                                  'N/A'
                                }</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {(task.status === 'COMPLETED' || task.status === 'FAILED') && (
                          <div className="text-xs text-gray-500">
                            Click to view details
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Results */}
            {results && (
              <div id="results-section">
                <ResultsView 
                  results={results} 
                  tasks={tasks} 
                  runId={runId} 
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Task Result Modal */}
      {selectedTask && (
        <TaskResultModal
          isOpen={showTaskModal}
          onClose={() => {
            setShowTaskModal(false);
            setSelectedTask(null);
          }}
          task={selectedTask}
          taskResult={getTaskResult(selectedTask.id)}
        />
      )}
    </div>
  );
};
