import React, { useState, useEffect } from 'react';
import { 
  Play, 
  Pause, 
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
  Trash2
} from 'lucide-react';
import { orchestrateApi, RunDetails, TaskDetails, RunResult } from '../services/api';
import { webSocketService } from '../services/websocket';
import { ResultsView } from './ResultsView';

interface RunStatusProps {
  runId: string | null;
  onRunSelected: (runId: string) => void;
}

export const RunStatus: React.FC<RunStatusProps> = ({ runId, onRunSelected }) => {
  const [selectedRun, setSelectedRun] = useState<RunDetails | null>(null);
  const [tasks, setTasks] = useState<TaskDetails[]>([]);
  const [results, setResults] = useState<RunResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [wsConnected, setWsConnected] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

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
      
      // Clear the current run and redirect to history
      setSelectedRun(null);
      onRunSelected('');
      
      // Show success message
      alert('Run deleted successfully');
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

  if (!runId) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
          <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Run Selected</h3>
          <p className="text-gray-600">
            Select a run from the history tab or create a new run to view its status.
          </p>
        </div>
      </div>
    );
  }

  if (loading && !selectedRun) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
          <Loader2 className="h-8 w-8 text-primary-500 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading run details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow-sm border border-red-200 p-8 text-center">
          <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-red-900 mb-2">Error Loading Run</h3>
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => runId && fetchRunDetails(runId)}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Run Overview */}
      {selectedRun && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                {getStatusIcon(selectedRun.status)}
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Run {selectedRun.id}</h2>
                  <p className="text-sm text-gray-600">{selectedRun.goal}</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(selectedRun.status)}`}>
                  {selectedRun.status}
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
                {selectedRun.status === 'RUNNING' && (
                  <button
                    onClick={() => setAutoRefresh(!autoRefresh)}
                    className={`p-2 rounded-md ${autoRefresh ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'}`}
                    title={autoRefresh ? 'Auto-refresh enabled' : 'Auto-refresh disabled'}
                  >
                    <RefreshCw className={`h-4 w-4 ${autoRefresh && !wsConnected ? 'animate-spin' : ''}`} />
                  </button>
                )}
                {/* View Results Button */}
                {selectedRun.status === 'COMPLETED' && results && (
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
      )}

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
            <div key={task.id} className="px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3 flex-1">
                  {getStatusIcon(task.status)}
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-gray-900 capitalize">{task.type}</span>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(task.status)}`}>
                        {task.status}
                      </span>
                      {task.deps && task.deps.length > 0 && (
                        <span className="text-xs text-gray-500">
                          Depends on {task.deps.length} task{task.deps.length > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 mt-1">{task.description}</p>
                    <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                      <span>Budget: ${task.budgetUSD}</span>
                      {task.result && (
                        <>
                          <span>Cost: ${task.result.cost.toFixed(3)}</span>
                          <span>Tokens: {task.result.tokens.toLocaleString()}</span>
                          {task.result.finishedAt && task.result.startedAt && (
                            <span>Duration: {Math.round((new Date(task.result.finishedAt).getTime() - new Date(task.result.startedAt).getTime()) / 1000)}s</span>
                          )}
                        </>
                      )}
                      {task.tools && task.tools.length > 0 && (
                        <span>Tools: {task.tools.join(', ')}</span>
                      )}
                    </div>
                    {task.result && task.result.error && (
                      <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                        <strong>Error:</strong> {task.result.error}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  {task.result && (
                    <button
                      onClick={() => {/* TODO: Show task details modal */}}
                      className="p-2 text-gray-400 hover:text-gray-600"
                      title="View task details"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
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
  );
};
