import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  RefreshCw,
  Calendar,
  DollarSign,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  AlertTriangle,
  Bot
} from 'lucide-react';
import { orchestrateApi, RunDetails, PromptTemplate, Conversation } from '../services/api';
import { RunDetailsPanel } from './RunDetailsPanel';
import { CreateRunModal } from './CreateRunModal';
import { ResizablePanels } from './ResizablePanels';
import { ConversationInterface } from './ConversationInterface';
import { AgentPromptManager } from './AgentPromptManager';
import { PromptsList } from './PromptsList';
import { PromptDetails } from './PromptDetails';
import { ConversationsList } from './ConversationsList';

export const Dashboard: React.FC = () => {
  const [runs, setRuns] = useState<RunDetails[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [activeView, setActiveView] = useState<'runs' | 'conversation' | 'prompts'>('runs');
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [showPromptManager, setShowPromptManager] = useState(false);
  const [selectedPrompt, setSelectedPrompt] = useState<PromptTemplate | null>(null);
  const [isDeletingPrompt, setIsDeletingPrompt] = useState<string | null>(null);
  const [promptsRefreshTrigger, setPromptsRefreshTrigger] = useState(0);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [conversationsRefreshTrigger, setConversationsRefreshTrigger] = useState(0);

  // Fetch all runs
  const fetchRuns = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await orchestrateApi.getAllRuns();
      setRuns(response.runs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch runs');
    } finally {
      setLoading(false);
    }
  };

  // Initial load and auto-refresh
  useEffect(() => {
    fetchRuns();
    
    if (autoRefresh) {
      const interval = setInterval(fetchRuns, 10000); // Refresh every 10 seconds
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  // Filter runs based on search and status
  const filteredRuns = runs.filter(run => {
    const matchesSearch = run.goal.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         run.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || run.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleRunCreated = (runId: string) => {
    setSelectedRunId(runId);
    setShowCreateModal(false);
    fetchRuns(); // Refresh the runs list
  };

  const handlePromptSelect = (prompt: PromptTemplate) => {
    setSelectedPrompt(prompt);
  };

  const handlePromptBack = () => {
    setSelectedPrompt(null);
  };

  const handlePromptDelete = async (promptId: string) => {
    try {
      setIsDeletingPrompt(promptId);
      await orchestrateApi.deletePromptTemplate(promptId);
      setSelectedPrompt(null);
    } catch (error) {
      console.error('Failed to delete prompt:', error);
    } finally {
      setIsDeletingPrompt(null);
    }
  };

  const handlePromptUpdated = (updatedPrompt: PromptTemplate) => {
    setSelectedPrompt(updatedPrompt);
    // Trigger refresh of prompts list
    setPromptsRefreshTrigger(prev => prev + 1);
  };

  const handleConversationSelect = (conversation: Conversation) => {
    setSelectedConversation(conversation);
    setSelectedConversationId(conversation.id);
  };

  const handleConversationChange = (conversationId: string) => {
    setSelectedConversationId(conversationId);
    // Trigger refresh of conversations list
    setConversationsRefreshTrigger(prev => prev + 1);
  };

  // Left Panel Content
  const leftPanelContent = (
    <>
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        {/* Navigation Tabs */}
        <div className="flex space-x-1 mb-4 bg-gray-100 p-1 rounded-lg">
          <button
            onClick={() => setActiveView('runs')}
            className={`flex-1 py-2 px-3 text-sm font-medium rounded-md transition-colors ${
              activeView === 'runs'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Runs
          </button>
          <button
            onClick={() => setActiveView('conversation')}
            className={`flex-1 py-2 px-3 text-sm font-medium rounded-md transition-colors ${
              activeView === 'conversation'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Chat
          </button>
          <button
            onClick={() => setActiveView('prompts')}
            className={`flex-1 py-2 px-3 text-sm font-medium rounded-md transition-colors ${
              activeView === 'prompts'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Prompts
          </button>
        </div>

        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">
            {activeView === 'runs' && 'AI Agent Runs'}
            {activeView === 'conversation' && 'Conversations'}
            {activeView === 'prompts' && 'Agent Prompts'}
          </h2>
          {activeView === 'runs' && (
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={`p-2 rounded-md transition-colors ${
                  autoRefresh ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'
                }`}
                title={autoRefresh ? 'Auto-refresh enabled' : 'Auto-refresh disabled'}
              >
                <RefreshCw className={`h-4 w-4 ${autoRefresh ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Run
              </button>
            </div>
          )}
        </div>

        {/* Search and Filter - Only for runs view */}
        {activeView === 'runs' && (
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search runs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="flex-1 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="PENDING">Pending</option>
                <option value="RUNNING">Running</option>
                <option value="COMPLETED">Completed</option>
                <option value="FAILED">Failed</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Content based on active view */}
      <div className="flex-1 overflow-auto">
        {activeView === 'runs' && (
          loading && runs.length === 0 ? (
          <div className="flex items-center justify-center h-32">
            <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
            <span className="ml-2 text-gray-600">Loading runs...</span>
          </div>
        ) : error ? (
          <div className="p-4 text-center">
            <AlertTriangle className="h-8 w-8 text-red-500 mx-auto mb-2" />
            <p className="text-red-600 text-sm">{error}</p>
            <button
              onClick={fetchRuns}
              className="mt-2 text-blue-600 hover:text-blue-800 text-sm"
            >
              Try again
            </button>
          </div>
        ) : filteredRuns.length === 0 ? (
          <div className="p-4 text-center">
            <div className="text-gray-400 mb-2">
              {searchTerm || statusFilter !== 'all' ? (
                <>
                  <Search className="h-8 w-8 mx-auto mb-2" />
                  <p>No runs match your filters</p>
                </>
              ) : (
                <>
                  <Plus className="h-8 w-8 mx-auto mb-2" />
                  <p>No runs yet</p>
                  <p className="text-sm text-gray-500">Create your first run to get started</p>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredRuns.map((run) => (
              <div
                key={run.id}
                onClick={() => setSelectedRunId(run.id)}
                className={`p-4 cursor-pointer transition-colors hover:bg-gray-50 ${
                  selectedRunId === run.id ? 'bg-blue-50 border-r-2 border-blue-500' : ''
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(run.status)}
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(run.status)}`}>
                      {run.status}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 flex items-center space-x-1">
                    <Calendar className="h-3 w-3" />
                    <span>{formatDate(run.startedAt)}</span>
                  </div>
                </div>
                
                <h3 className="font-medium text-gray-900 mb-1 line-clamp-2">
                  {run.goal}
                </h3>
                
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <div className="flex items-center space-x-3">
                    <span className="flex items-center space-x-1">
                      <CheckCircle className="h-3 w-3" />
                      <span>{run.completedTasks}/{run.taskCount}</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <DollarSign className="h-3 w-3" />
                      <span>${run.totalCost.toFixed(2)}</span>
                    </span>
                  </div>
                  <span className="text-xs text-gray-400">ID: {run.id.slice(-8)}</span>
                </div>
              </div>
            ))}
          </div>
        )
        )}

        {activeView === 'conversation' && (
          <ConversationsList
            onConversationSelect={handleConversationSelect}
            selectedConversationId={selectedConversationId || undefined}
            refreshTrigger={conversationsRefreshTrigger}
          />
        )}

        {activeView === 'prompts' && (
          <PromptsList
            onPromptSelect={handlePromptSelect}
            selectedPromptId={selectedPrompt?.id}
            refreshTrigger={promptsRefreshTrigger}
          />
        )}
      </div>
    </>
  );

  // Right Panel Content
  const rightPanelContent = (() => {
    if (activeView === 'conversation') {
      return (
        <ConversationInterface
          conversationId={selectedConversationId || undefined}
          onConversationChange={handleConversationChange}
        />
      );
    }

    if (activeView === 'prompts') {
      return selectedPrompt ? (
        <PromptDetails
          prompt={selectedPrompt}
          onBack={handlePromptBack}
          onDelete={handlePromptDelete}
          onPromptUpdated={handlePromptUpdated}
          isDeleting={isDeletingPrompt === selectedPrompt.id}
        />
      ) : (
        <div className="flex-1 flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <div className="text-gray-400 mb-4">
              <Bot className="h-16 w-16 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Prompt</h3>
              <p className="text-gray-600">
                Choose a prompt from the list to view its details, schemas, and metadata.
              </p>
            </div>
          </div>
        </div>
      );
    }

    // Default runs view
    return selectedRunId ? (
      <RunDetailsPanel 
        runId={selectedRunId} 
        onRunDeleted={() => {
          setSelectedRunId(null);
          fetchRuns();
        }}
      />
    ) : (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-gray-400 mb-4">
            <CheckCircle className="h-16 w-16 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Run</h3>
            <p className="text-gray-600">
              Choose a run from the list to view its details, tasks, and results.
            </p>
          </div>
        </div>
      </div>
    );
  })();

  return (
    <>
      <ResizablePanels
        leftPanel={leftPanelContent}
        rightPanel={rightPanelContent}
        initialLeftWidth={33.33}
        minLeftWidth={20}
        maxLeftWidth={60}
      />

      {/* Create Run Modal */}
      {showCreateModal && (
        <CreateRunModal
          onClose={() => setShowCreateModal(false)}
          onRunCreated={handleRunCreated}
        />
      )}
    </>
  );
};
