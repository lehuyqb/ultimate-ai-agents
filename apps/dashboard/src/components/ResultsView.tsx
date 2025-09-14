import React, { useState } from 'react';
import { 
  Download, 
  Eye, 
  EyeOff, 
  FileText, 
  DollarSign, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  Copy,
  ExternalLink,
  Star,
  TrendingUp,
  Users,
  Zap,
  BookOpen,
  FileCheck,
  Share2,
  Printer,
  Maximize2,
  Minimize2,
  GitBranch,
  Bot,
  MessageSquare,
  Shield
} from 'lucide-react';
import { RunResult, TaskDetails } from '../services/api';
import { TaskOutputRenderer } from './TaskOutputRenderer';
import { TaskDependencyTree } from './TaskDependencyTree';

interface ResultsViewProps {
  results: RunResult;
  tasks: TaskDetails[];
  runId: string;
}

export const ResultsView: React.FC<ResultsViewProps> = ({ results, tasks, runId }) => {
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set());
  const [showRawData, setShowRawData] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeTab, setActiveTab] = useState<'summary' | 'output' | 'tasks' | 'tree' | 'agents' | 'conversation' | 'guardrails' | 'raw'>('summary');
  const [selectedTaskId, setSelectedTaskId] = useState<string | undefined>();

  const toggleTaskExpansion = (taskId: string) => {
    const newExpanded = new Set(expandedTasks);
    if (newExpanded.has(taskId)) {
      newExpanded.delete(taskId);
    } else {
      newExpanded.add(taskId);
    }
    setExpandedTasks(newExpanded);
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy to clipboard:', err);
    }
  };

  const downloadResults = () => {
    const data = {
      runId: results.runId,
      status: results.status,
      finalOutput: results.finalOutput,
      metadata: results.metadata,
      taskResults: results.taskResults,
      tasks: tasks,
      timestamp: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `run-${runId}-results.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadFinalOutput = () => {
    if (!results.finalOutput) return;
    
    const blob = new Blob([results.finalOutput], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `run-${runId}-output.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatTaskResult = (result: any) => {
    if (typeof result === 'string') {
      return result;
    }
    if (result && typeof result === 'object') {
      return JSON.stringify(result, null, 2);
    }
    return String(result);
  };

  const getTaskResult = (taskId: string) => {
    const taskResult = results.taskResults.find(([id]) => id === taskId);
    return taskResult ? taskResult[1] : null;
  };

  const formatFinalOutput = (output: string) => {
    // Try to detect if it's markdown
    if (output.includes('##') || output.includes('**') || output.includes('*')) {
      return output;
    }
    return output;
  };

  const getEfficiencyScore = () => {
    const costPerTask = results.metadata.totalCost / results.metadata.taskCount;
    const tokensPerTask = results.metadata.totalTokens / results.metadata.taskCount;
    
    // Simple efficiency scoring (lower cost and tokens = higher score)
    const costScore = Math.max(0, 100 - (costPerTask * 100));
    const tokenScore = Math.max(0, 100 - (tokensPerTask / 100));
    
    return Math.round((costScore + tokenScore) / 2);
  };

  const exportToPDF = () => {
    // TODO: Implement PDF export
    alert('PDF export coming soon!');
  };

  const exportToWord = () => {
    // TODO: Implement Word export
    alert('Word export coming soon!');
  };

  const printResults = () => {
    window.print();
  };

  return (
    <div className={`space-y-6 ${isFullscreen ? 'fixed inset-0 bg-white z-50 p-6 overflow-auto' : ''}`}>
      {/* Beautiful Header with Gradient */}
      <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 rounded-xl shadow-lg text-white overflow-hidden">
        <div className="px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-white/20 rounded-lg backdrop-blur-sm">
                <CheckCircle className="h-8 w-8 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Run Results</h2>
                <p className="text-blue-100 mt-1">AI agents have completed your task successfully</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setIsFullscreen(!isFullscreen)}
                className="p-2 bg-white/20 rounded-lg backdrop-blur-sm hover:bg-white/30 transition-colors"
                title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              >
                {isFullscreen ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
              </button>
              <button
                onClick={printResults}
                className="p-2 bg-white/20 rounded-lg backdrop-blur-sm hover:bg-white/30 transition-colors"
                title="Print results"
              >
                <Printer className="h-5 w-5" />
              </button>
              <button
                onClick={downloadResults}
                className="inline-flex items-center px-4 py-2 bg-white/20 rounded-lg backdrop-blur-sm hover:bg-white/30 transition-colors font-medium"
              >
                <Download className="h-4 w-4 mr-2" />
                Export
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6" aria-label="Tabs">
            {[
              { id: 'summary', label: 'Summary', icon: TrendingUp },
              { id: 'output', label: 'Final Output', icon: FileText },
              { id: 'tasks', label: 'Task Details', icon: CheckCircle },
              { id: 'tree', label: 'Dependency Tree', icon: GitBranch },
              { id: 'agents', label: 'Agent Prompts', icon: Bot },
              { id: 'conversation', label: 'Conversation', icon: MessageSquare },
              { id: 'guardrails', label: 'Guardrails', icon: Shield },
              { id: 'raw', label: 'Raw Data', icon: Eye },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        {activeTab === 'summary' && (
          <div className="p-6">
            {/* Key Metrics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-green-700">Total Cost</p>
                    <p className="text-3xl font-bold text-green-800">${results.metadata.totalCost.toFixed(2)}</p>
                  </div>
                  <DollarSign className="h-8 w-8 text-green-600" />
                </div>
              </div>
              
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-blue-700">Tokens Used</p>
                    <p className="text-3xl font-bold text-blue-800">{results.metadata.totalTokens.toLocaleString()}</p>
                  </div>
                  <Zap className="h-8 w-8 text-blue-600" />
                </div>
              </div>
              
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border border-purple-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-purple-700">Tasks Completed</p>
                    <p className="text-3xl font-bold text-purple-800">
                      {results.metadata.completedTasks}/{results.metadata.taskCount}
                    </p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-purple-600" />
                </div>
              </div>
              
              <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-6 border border-orange-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-orange-700">Efficiency Score</p>
                    <p className="text-3xl font-bold text-orange-800">{getEfficiencyScore()}%</p>
                  </div>
                  <Star className="h-8 w-8 text-orange-600" />
                </div>
              </div>
            </div>

            {/* Task Summary */}
            <div className="bg-gray-50 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Task Summary</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {tasks.map((task) => (
                  <div key={task.id} className="bg-white rounded-lg p-4 border border-gray-200">
                    <div className="flex items-center space-x-3">
                      {task.status === 'COMPLETED' ? (
                        <CheckCircle className="h-5 w-5 text-green-500" />
                      ) : (
                        <AlertCircle className="h-5 w-5 text-red-500" />
                      )}
                      <div>
                        <p className="font-medium text-gray-900 capitalize">{task.type}</p>
                        <p className="text-sm text-gray-600">{task.description}</p>
                      </div>
                    </div>
                    {task.result && (
                      <div className="mt-3 flex items-center justify-between text-sm text-gray-500">
                        <span>Cost: ${task.result.cost.toFixed(3)}</span>
                        <span>Tokens: {task.result.tokens.toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'output' && (
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900">Final Output</h3>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => copyToClipboard(results.finalOutput || '')}
                  className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                >
                  <Copy className="h-4 w-4 mr-2" />
                  {copied ? 'Copied!' : 'Copy'}
                </button>
                <button
                  onClick={downloadFinalOutput}
                  className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </button>
              </div>
            </div>
            
            {results.finalOutput ? (
              <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                <div className="prose max-w-none">
                  <div className="text-gray-800 leading-relaxed whitespace-pre-wrap">
                    {formatFinalOutput(results.finalOutput)}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-yellow-50 rounded-xl p-6 border border-yellow-200">
                <div className="flex items-center space-x-3">
                  <AlertCircle className="h-6 w-6 text-yellow-600" />
                  <div>
                    <h4 className="text-lg font-medium text-yellow-800">No Final Output Available</h4>
                    <p className="text-yellow-700 mt-1">
                      The final output is not yet available. This may be because the run is still in progress or the aggregation process hasn't completed.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Task Details</h3>
            <div className="space-y-4">
              {tasks.map((task) => {
                const taskResult = getTaskResult(task.id);
                const isExpanded = expandedTasks.has(task.id);
                
                return (
                  <div key={task.id} className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        {task.status === 'COMPLETED' ? (
                          <CheckCircle className="h-6 w-6 text-green-500" />
                        ) : (
                          <AlertCircle className="h-6 w-6 text-red-500" />
                        )}
                        <div>
                          <h4 className="font-semibold text-gray-900 capitalize">{task.type}</h4>
                          <p className="text-sm text-gray-600">{task.description}</p>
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
                      {taskResult && (
                        <button
                          onClick={() => toggleTaskExpansion(task.id)}
                          className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                        >
                          {isExpanded ? <EyeOff className="h-4 w-4 mr-2" /> : <Eye className="h-4 w-4 mr-2" />}
                          {isExpanded ? 'Hide' : 'Show'} Result
                        </button>
                      )}
                    </div>
                    
                    {isExpanded && taskResult && (
                      <div className="mt-6 p-4 bg-white rounded-lg border border-gray-200">
                        <TaskOutputRenderer
                          output={taskResult}
                          taskType={task.type}
                          showRaw={showRawData}
                          onCopy={copyToClipboard}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'tree' && (
          <div className="p-6">
            <TaskDependencyTree 
              tasks={tasks}
              onTaskSelect={(task) => {
                setSelectedTaskId(task.id);
                // Switch to tasks tab to show the selected task details
                setActiveTab('tasks');
                // Expand the selected task
                setExpandedTasks(prev => {
                  const newSet = new Set(prev);
                  newSet.add(task.id);
                  return newSet;
                });
              }}
              selectedTaskId={selectedTaskId}
            />
          </div>
        )}

        {activeTab === 'agents' && (
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Agent Prompts & Role-Aware Planning</h3>
            
            {/* Agent Prompts Section */}
            <div className="mb-8">
              <h4 className="text-md font-medium text-gray-800 mb-4">Generated Agent Prompts</h4>
              <div className="grid gap-4">
                {results.metadata?.agentPrompts?.map((prompt: any, index: number) => (
                  <div key={index} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <Bot className="w-5 h-5 text-blue-600" />
                        <span className="font-medium text-gray-900">{prompt.agentType}</span>
                        <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                          {prompt.promptId ? 'Custom' : 'Default'}
                        </span>
                      </div>
                      <span className="text-sm text-gray-500">
                        {prompt.systemPrompt?.length || 0} chars
                      </span>
                    </div>
                    <div className="bg-white rounded p-3 border">
                      <pre className="text-sm text-gray-700 whitespace-pre-wrap">
                        {prompt.systemPrompt || 'No system prompt available'}
                      </pre>
                    </div>
                    {prompt.variables && Object.keys(prompt.variables).length > 0 && (
                      <div className="mt-3">
                        <p className="text-sm font-medium text-gray-600 mb-2">Variables:</p>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          {Object.entries(prompt.variables).map(([key, value]) => (
                            <div key={key} className="flex justify-between">
                              <span className="text-gray-600">{key}:</span>
                              <span className="text-gray-900 font-mono">{String(value)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )) || (
                  <div className="text-center py-8 text-gray-500">
                    <Bot className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                    <p>No agent prompts available for this run</p>
                  </div>
                )}
              </div>
            </div>

            {/* Task Prompt Usage */}
            <div>
              <h4 className="text-md font-medium text-gray-800 mb-4">Task Prompt Usage</h4>
              <div className="space-y-3">
                {tasks.map(task => (
                  <div key={task.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className={`w-3 h-3 rounded-full ${
                        task.status === 'COMPLETED' ? 'bg-green-500' :
                        task.status === 'FAILED' ? 'bg-red-500' :
                        task.status === 'IN_PROGRESS' ? 'bg-yellow-500' : 'bg-gray-400'
                      }`} />
                      <span className="font-medium text-gray-900">{task.type}</span>
                      <span className="text-sm text-gray-600">{task.description}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      {task.promptId ? (
                        <>
                          <Bot className="w-4 h-4 text-blue-600" />
                          <span className="text-sm text-blue-600 font-mono">{task.promptId}</span>
                        </>
                      ) : (
                        <span className="text-sm text-gray-500">Default prompt</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'conversation' && (
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Conversation & Interactive UX</h3>
            
            {/* Conversation Hints */}
            <div className="mb-8">
              <h4 className="text-md font-medium text-gray-800 mb-4">Conversation Hints</h4>
              <div className="grid gap-3">
                {results.metadata?.conversationHints?.map((hint: any, index: number) => (
                  <div key={index} className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                    <div className="flex items-start space-x-3">
                      <MessageSquare className="w-5 h-5 text-blue-600 mt-0.5" />
                      <div>
                        <p className="font-medium text-blue-900">{hint.suggestion}</p>
                        <p className="text-sm text-blue-700 mt-1">{hint.description}</p>
                        {hint.category && (
                          <span className="inline-block mt-2 px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                            {hint.category}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )) || (
                  <div className="text-center py-8 text-gray-500">
                    <MessageSquare className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                    <p>No conversation hints available</p>
                  </div>
                )}
              </div>
            </div>

            {/* Conversational Summary */}
            <div>
              <h4 className="text-md font-medium text-gray-800 mb-4">Conversational Summary</h4>
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <p className="text-gray-700">
                  {results.metadata?.conversationalSummary || 
                   'This run was executed as a traditional task-based workflow. No conversational context is available.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'guardrails' && (
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Guardrails & Validation</h3>
            
            {/* Validation Results */}
            <div className="mb-8">
              <h4 className="text-md font-medium text-gray-800 mb-4">Validation Results</h4>
              <div className="grid gap-4">
                {results.metadata?.validationResults ? (
                  <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                    <div className="flex items-center space-x-2 mb-2">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <span className="font-medium text-green-900">All Validations Passed</span>
                    </div>
                    <div className="text-sm text-green-700">
                      <p>✓ Budget constraints satisfied</p>
                      <p>✓ DAG structure valid</p>
                      <p>✓ Task configurations compliant</p>
                      <p>✓ Agent prompts validated</p>
                    </div>
                  </div>
                ) : (
                  <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
                    <div className="flex items-center space-x-2 mb-2">
                      <AlertCircle className="w-5 h-5 text-yellow-600" />
                      <span className="font-medium text-yellow-900">Validation Status Unknown</span>
                    </div>
                    <p className="text-sm text-yellow-700">
                      This run was executed before guardrails validation was implemented.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Constraints Applied */}
            <div className="mb-8">
              <h4 className="text-md font-medium text-gray-800 mb-4">Applied Constraints</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center space-x-2 mb-2">
                    <Shield className="w-4 h-4 text-gray-600" />
                    <span className="font-medium text-gray-900">Budget Limits</span>
                  </div>
                  <p className="text-sm text-gray-600">Max: $3.00</p>
                  <p className="text-sm text-gray-600">Used: ${results.metadata?.totalCost?.toFixed(2) || '0.00'}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center space-x-2 mb-2">
                    <GitBranch className="w-4 h-4 text-gray-600" />
                    <span className="font-medium text-gray-900">DAG Limits</span>
                  </div>
                  <p className="text-sm text-gray-600">Max Depth: 3</p>
                  <p className="text-sm text-gray-600">Max Children: 5</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center space-x-2 mb-2">
                    <Clock className="w-4 h-4 text-gray-600" />
                    <span className="font-medium text-gray-900">Timeout Limits</span>
                  </div>
                  <p className="text-sm text-gray-600">Min: 30s</p>
                  <p className="text-sm text-gray-600">Max: 3600s</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center space-x-2 mb-2">
                    <Bot className="w-4 h-4 text-gray-600" />
                    <span className="font-medium text-gray-900">Agent Tools</span>
                  </div>
                  <p className="text-sm text-gray-600">Allowlist enforced</p>
                  <p className="text-sm text-gray-600">Schema validated</p>
                </div>
              </div>
            </div>

            {/* Error Logs */}
            {results.metadata?.validationErrors && results.metadata.validationErrors.length > 0 && (
              <div>
                <h4 className="text-md font-medium text-gray-800 mb-4">Validation Errors</h4>
                <div className="space-y-2">
                  {results.metadata.validationErrors.map((error: string, index: number) => (
                    <div key={index} className="bg-red-50 rounded-lg p-3 border border-red-200">
                      <div className="flex items-center space-x-2">
                        <AlertCircle className="w-4 h-4 text-red-600" />
                        <span className="text-sm text-red-800">{error}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'raw' && (
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Raw Data</h3>
            <div className="bg-gray-900 rounded-xl p-6 overflow-auto">
              <pre className="text-sm text-gray-300 whitespace-pre-wrap">
                {JSON.stringify(results, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
