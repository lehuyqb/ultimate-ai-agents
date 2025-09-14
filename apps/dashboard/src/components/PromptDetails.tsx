import React, { useState } from 'react';
import { Bot, TrendingUp, Clock, Edit, Trash2, ArrowLeft, Save, X } from 'lucide-react';
import { PromptTemplate, orchestrateApi } from '../services/api';

interface PromptDetailsProps {
  prompt: PromptTemplate;
  onBack: () => void;
  onEdit?: (prompt: PromptTemplate) => void;
  onDelete?: (promptId: string) => void;
  onPromptUpdated?: (updatedPrompt: PromptTemplate) => void;
  isDeleting?: boolean;
}

export const PromptDetails: React.FC<PromptDetailsProps> = ({ 
  prompt, 
  onBack, 
  onEdit, 
  onDelete, 
  onPromptUpdated,
  isDeleting = false 
}) => {
  const [isEditingPrompt, setIsEditingPrompt] = useState(false);
  const [editedSystemPrompt, setEditedSystemPrompt] = useState(prompt.systemPrompt);
  const [editedInputSchema, setEditedInputSchema] = useState(JSON.stringify(prompt.inputSchema, null, 2));
  const [editedOutputSchema, setEditedOutputSchema] = useState(JSON.stringify(prompt.outputSchema, null, 2));
  const [editedVariables, setEditedVariables] = useState(JSON.stringify(prompt.variables || {}, null, 2));
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getQualityColor = (score: number) => {
    if (score >= 0.8) return 'text-green-600 bg-green-100';
    if (score >= 0.6) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const handleDelete = () => {
    if (window.confirm('Are you sure you want to delete this prompt template? This action cannot be undone.')) {
      onDelete?.(prompt.id);
    }
  };

  const handleEditPrompt = () => {
    setIsEditingPrompt(true);
    setEditedSystemPrompt(prompt.systemPrompt);
    setEditedInputSchema(JSON.stringify(prompt.inputSchema, null, 2));
    setEditedOutputSchema(JSON.stringify(prompt.outputSchema, null, 2));
    setEditedVariables(JSON.stringify(prompt.variables || {}, null, 2));
    setSaveError(null);
  };

  const handleCancelEdit = () => {
    setIsEditingPrompt(false);
    setEditedSystemPrompt(prompt.systemPrompt);
    setEditedInputSchema(JSON.stringify(prompt.inputSchema, null, 2));
    setEditedOutputSchema(JSON.stringify(prompt.outputSchema, null, 2));
    setEditedVariables(JSON.stringify(prompt.variables || {}, null, 2));
    setSaveError(null);
  };

  const handleSavePrompt = async () => {
    if (editedSystemPrompt.trim() === '') {
      setSaveError('System prompt cannot be empty');
      return;
    }

    // Validate JSON fields
    let parsedInputSchema, parsedOutputSchema, parsedVariables;
    
    try {
      parsedInputSchema = JSON.parse(editedInputSchema);
    } catch (error) {
      setSaveError('Invalid JSON in Input Schema');
      return;
    }

    try {
      parsedOutputSchema = JSON.parse(editedOutputSchema);
    } catch (error) {
      setSaveError('Invalid JSON in Output Schema');
      return;
    }

    try {
      parsedVariables = JSON.parse(editedVariables);
    } catch (error) {
      setSaveError('Invalid JSON in Variables');
      return;
    }

    try {
      setIsSaving(true);
      setSaveError(null);

      const updatedPrompt = await orchestrateApi.updatePromptTemplate(prompt.id, {
        systemPrompt: editedSystemPrompt.trim(),
        title: prompt.title,
        archetypeId: prompt.archetypeId,
        inputSchema: parsedInputSchema,
        outputSchema: parsedOutputSchema,
        variables: parsedVariables
      });

      setIsEditingPrompt(false);
      onPromptUpdated?.(updatedPrompt);
    } catch (error) {
      console.error('Failed to save prompt:', error);
      setSaveError(error instanceof Error ? error.message : 'Failed to save prompt');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
            title="Back to prompts list"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">{prompt.title}</h2>
            <p className="text-sm text-gray-600">{prompt.archetype.name}</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          {!isEditingPrompt ? (
            <>
              <button
                onClick={handleEditPrompt}
                className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                title="Edit prompt"
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit
              </button>
              {onDelete && (
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="p-2 text-gray-400 hover:text-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  title="Delete prompt"
                >
                  {isDeleting ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-red-600"></div>
                  ) : (
                    <Trash2 className="w-5 h-5" />
                  )}
                </button>
              )}
            </>
          ) : (
            <>
              <button
                onClick={handleSavePrompt}
                disabled={isSaving || editedSystemPrompt.trim() === ''}
                className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSaving ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Save Changes
                  </>
                )}
              </button>
              <button
                onClick={handleCancelEdit}
                disabled={isSaving}
                className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <X className="w-4 h-4 mr-2" />
                Cancel
              </button>
            </>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex items-center">
              <TrendingUp className="w-5 h-5 text-blue-600 mr-2" />
              <div>
                <p className="text-sm font-medium text-blue-900">Quality Score</p>
                <p className="text-2xl font-bold text-blue-600">
                  {(prompt.scoreQuality * 100).toFixed(0)}%
                </p>
              </div>
            </div>
          </div>
          <div className="bg-green-50 p-4 rounded-lg">
            <div className="flex items-center">
              <Bot className="w-5 h-5 text-green-600 mr-2" />
              <div>
                <p className="text-sm font-medium text-green-900">Usage Count</p>
                <p className="text-2xl font-bold text-green-600">{prompt.usageCount}</p>
              </div>
            </div>
          </div>
          <div className="bg-purple-50 p-4 rounded-lg">
            <div className="flex items-center">
              <Clock className="w-5 h-5 text-purple-600 mr-2" />
              <div>
                <p className="text-sm font-medium text-purple-900">Version</p>
                <p className="text-2xl font-bold text-purple-600">v{prompt.version}</p>
              </div>
            </div>
          </div>
        </div>

        {/* System Prompt */}
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-3">System Prompt</h3>
          
          {isEditingPrompt ? (
            <div className="space-y-3">
              <textarea
                value={editedSystemPrompt}
                onChange={(e) => setEditedSystemPrompt(e.target.value)}
                className="w-full h-64 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                placeholder="Enter system prompt..."
              />
              
              {saveError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-sm text-red-600">{saveError}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-gray-50 p-4 rounded-lg">
              <pre className="text-sm text-gray-800 whitespace-pre-wrap font-mono">
                {prompt.systemPrompt}
              </pre>
            </div>
          )}
        </div>

        {/* Schemas */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-3">Input Schema</h3>
            {isEditingPrompt ? (
              <textarea
                value={editedInputSchema}
                onChange={(e) => setEditedInputSchema(e.target.value)}
                className="w-full h-48 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                placeholder="Enter input schema JSON..."
              />
            ) : (
              <div className="bg-gray-50 p-4 rounded-lg">
                <pre className="text-sm text-gray-800 whitespace-pre-wrap">
                  {JSON.stringify(prompt.inputSchema, null, 2)}
                </pre>
              </div>
            )}
          </div>
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-3">Output Schema</h3>
            {isEditingPrompt ? (
              <textarea
                value={editedOutputSchema}
                onChange={(e) => setEditedOutputSchema(e.target.value)}
                className="w-full h-48 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                placeholder="Enter output schema JSON..."
              />
            ) : (
              <div className="bg-gray-50 p-4 rounded-lg">
                <pre className="text-sm text-gray-800 whitespace-pre-wrap">
                  {JSON.stringify(prompt.outputSchema, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>

        {/* Variables */}
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-3">Variables</h3>
          {isEditingPrompt ? (
            <textarea
              value={editedVariables}
              onChange={(e) => setEditedVariables(e.target.value)}
              className="w-full h-32 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
              placeholder="Enter variables JSON..."
            />
          ) : (
            <div className="bg-gray-50 p-4 rounded-lg">
              <pre className="text-sm text-gray-800 whitespace-pre-wrap">
                {JSON.stringify(prompt.variables || {}, null, 2)}
              </pre>
            </div>
          )}
        </div>

        {/* Metadata */}
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-3">Metadata</h3>
          <div className="bg-gray-50 p-4 rounded-lg">
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <dt className="text-sm font-medium text-gray-500">Created</dt>
                <dd className="text-sm text-gray-900">{formatDate(prompt.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Updated</dt>
                <dd className="text-sm text-gray-900">{formatDate(prompt.updatedAt)}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Hash</dt>
                <dd className="text-sm text-gray-900 font-mono break-all">{prompt.hash}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Variables Count</dt>
                <dd className="text-sm text-gray-900">
                  {Object.keys(prompt.variables || {}).length} variables
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
};
