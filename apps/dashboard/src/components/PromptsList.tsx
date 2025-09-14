import React, { useState, useEffect } from 'react';
import { Search, Bot, TrendingUp, Clock, Plus } from 'lucide-react';
import { orchestrateApi, AgentArchetype, PromptTemplate } from '../services/api';

interface PromptsListProps {
  onPromptSelect: (prompt: PromptTemplate) => void;
  selectedPromptId?: string;
  refreshTrigger?: number; // Add refresh trigger prop
}

export const PromptsList: React.FC<PromptsListProps> = ({ onPromptSelect, selectedPromptId, refreshTrigger }) => {
  const [prompts, setPrompts] = useState<PromptTemplate[]>([]);
  const [archetypes, setArchetypes] = useState<AgentArchetype[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedArchetype, setSelectedArchetype] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  // Watch for refresh trigger changes
  useEffect(() => {
    if (refreshTrigger && refreshTrigger > 0) {
      fetchData();
    }
  }, [refreshTrigger]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const [promptsData, archetypesData] = await Promise.all([
        orchestrateApi.getPromptTemplates(),
        orchestrateApi.getPromptArchetypes()
      ]);

      setPrompts(promptsData);
      setArchetypes(archetypesData);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      setError(error instanceof Error ? error.message : 'Failed to fetch prompts');
    } finally {
      setIsLoading(false);
    }
  };

  const filteredPrompts = prompts.filter(prompt => {
    const matchesSearch = prompt.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         prompt.systemPrompt.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         prompt.archetype.name.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesArchetype = selectedArchetype === 'all' || prompt.archetypeId === selectedArchetype;
    
    return matchesSearch && matchesArchetype;
  });

  const getQualityColor = (score: number) => {
    if (score >= 0.8) return 'text-green-600 bg-green-100';
    if (score >= 0.6) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const truncateText = (text: string, maxLength: number) => {
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
        <span className="ml-2 text-gray-600">Loading prompts...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 text-center">
        <div className="text-red-500 mb-2">
          <Bot className="h-8 w-8 mx-auto mb-2" />
          <p className="text-red-600 text-sm">{error}</p>
        </div>
        <button
          onClick={fetchData}
          className="text-blue-600 hover:text-blue-800 text-sm"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Search and Filter */}
      <div className="p-4 border-b border-gray-200 bg-gray-50">
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search prompts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <select
            value={selectedArchetype}
            onChange={(e) => setSelectedArchetype(e.target.value)}
            className="w-full py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All Archetypes</option>
            {archetypes.map(archetype => (
              <option key={archetype.id} value={archetype.id}>
                {archetype.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Prompts List */}
      <div className="flex-1 overflow-auto">
        {filteredPrompts.length === 0 ? (
          <div className="p-4 text-center">
            <div className="text-gray-400 mb-2">
              {searchTerm || selectedArchetype !== 'all' ? (
                <>
                  <Search className="h-8 w-8 mx-auto mb-2" />
                  <p>No prompts match your filters</p>
                </>
              ) : (
                <>
                  <Bot className="h-8 w-8 mx-auto mb-2" />
                  <p>No prompts yet</p>
                  <p className="text-sm text-gray-500">Create your first prompt to get started</p>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredPrompts.map((prompt) => (
              <div
                key={prompt.id}
                onClick={() => onPromptSelect(prompt)}
                className={`p-4 cursor-pointer transition-colors hover:bg-gray-50 ${
                  selectedPromptId === prompt.id ? 'bg-blue-50 border-r-2 border-blue-500' : ''
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <Bot className="h-4 w-4 text-blue-500" />
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getQualityColor(prompt.scoreQuality)}`}>
                      {(prompt.scoreQuality * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 flex items-center space-x-1">
                    <Clock className="h-3 w-3" />
                    <span>{formatDate(prompt.updatedAt)}</span>
                  </div>
                </div>
                
                <h3 className="font-medium text-gray-900 mb-1 line-clamp-2">
                  {prompt.title}
                </h3>
                
                <p className="text-sm text-gray-600 mb-2">
                  {prompt.archetype.name}
                </p>
                
                <p className="text-xs text-gray-500 mb-2 line-clamp-2">
                  {truncateText(prompt.systemPrompt, 100)}
                </p>
                
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <div className="flex items-center space-x-3">
                    <span className="flex items-center space-x-1">
                      <TrendingUp className="h-3 w-3" />
                      <span>{prompt.usageCount} uses</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <Clock className="h-3 w-3" />
                      <span>v{prompt.version}</span>
                    </span>
                  </div>
                  <span className="text-xs text-gray-400">ID: {prompt.id.slice(-8)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};
