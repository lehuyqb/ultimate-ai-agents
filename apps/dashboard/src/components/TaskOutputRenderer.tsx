import React, { useState } from 'react';
import { 
  ChevronDown, 
  ChevronRight, 
  Copy, 
  FileText, 
  Code, 
  Image, 
  Link,
  CheckCircle,
  AlertCircle,
  Info
} from 'lucide-react';

interface TaskOutputRendererProps {
  output: any;
  taskType: string;
  showRaw?: boolean;
  onCopy?: (text: string) => void;
}

export const TaskOutputRenderer: React.FC<TaskOutputRendererProps> = ({ 
  output, 
  taskType, 
  showRaw = false, 
  onCopy 
}) => {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());

  const toggleSection = (key: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(key)) {
      newExpanded.delete(key);
    } else {
      newExpanded.add(key);
    }
    setExpandedSections(newExpanded);
  };

  const copyToClipboard = (text: string) => {
    if (onCopy) {
      onCopy(text);
    }
  };

  const renderValue = (value: any, key?: string): React.ReactNode => {
    if (value === null || value === undefined) {
      return <span className="text-gray-400 italic">null</span>;
    }

    if (typeof value === 'boolean') {
      return (
        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
          value ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
        }`}>
          {value ? 'true' : 'false'}
        </span>
      );
    }

    if (typeof value === 'number') {
      return <span className="font-mono text-blue-600">{value}</span>;
    }

    if (typeof value === 'string') {
      // Check if it's a URL
      if (value.match(/^https?:\/\/.+/)) {
        return (
          <a 
            href={value} 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-blue-600 hover:text-blue-800 underline inline-flex items-center"
          >
            <Link className="h-3 w-3 mr-1" />
            {value}
          </a>
        );
      }

      // Check if it's a long text (likely content)
      if (value.length > 100) {
        const isExpanded = key ? expandedSections.has(key) : false;
        return (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">
                {value.length} characters
              </span>
              <button
                onClick={() => key && toggleSection(key)}
                className="flex items-center text-xs text-blue-600 hover:text-blue-800"
              >
                {isExpanded ? <ChevronDown className="h-3 w-3 mr-1" /> : <ChevronRight className="h-3 w-3 mr-1" />}
                {isExpanded ? 'Show less' : 'Show more'}
              </button>
            </div>
            <div className={`bg-gray-50 p-3 rounded-md border ${isExpanded ? '' : 'max-h-32 overflow-hidden'}`}>
              <div className="whitespace-pre-wrap text-sm text-gray-700">
                {isExpanded ? value : `${value.substring(0, 200)}${value.length > 200 ? '...' : ''}`}
              </div>
            </div>
          </div>
        );
      }

      return <span className="text-gray-700">{value}</span>;
    }

    if (Array.isArray(value)) {
      if (value.length === 0) {
        return <span className="text-gray-400 italic">Empty array</span>;
      }

      const isExpanded = key ? expandedSections.has(key) : false;
      return (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">
              Array ({value.length} items)
            </span>
            <button
              onClick={() => key && toggleSection(key)}
              className="flex items-center text-xs text-blue-600 hover:text-blue-800"
            >
              {isExpanded ? <ChevronDown className="h-3 w-3 mr-1" /> : <ChevronRight className="h-3 w-3 mr-1" />}
              {isExpanded ? 'Collapse' : 'Expand'}
            </button>
          </div>
          {isExpanded && (
            <div className="space-y-2 ml-4">
              {value.map((item, index) => (
                <div key={index} className="flex items-start space-x-2">
                  <span className="text-xs text-gray-500 font-mono w-6">{index}:</span>
                  <div className="flex-1">{renderValue(item, `${key}-${index}`)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (typeof value === 'object') {
      const keys = Object.keys(value);
      if (keys.length === 0) {
        return <span className="text-gray-400 italic">Empty object</span>;
      }

      const isExpanded = key ? expandedSections.has(key) : false;
      return (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">
              Object ({keys.length} properties)
            </span>
            <button
              onClick={() => key && toggleSection(key)}
              className="flex items-center text-xs text-blue-600 hover:text-blue-800"
            >
              {isExpanded ? <ChevronDown className="h-3 w-3 mr-1" /> : <ChevronRight className="h-3 w-3 mr-1" />}
              {isExpanded ? 'Collapse' : 'Expand'}
            </button>
          </div>
          {isExpanded && (
            <div className="space-y-2 ml-4">
              {keys.map((objKey) => (
                <div key={objKey} className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-medium text-gray-600">{objKey}:</span>
                  </div>
                  <div className="ml-4">{renderValue(value[objKey], `${key}-${objKey}`)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    return <span className="font-mono text-gray-600">{String(value)}</span>;
  };

  const renderTaskSpecificOutput = (output: any): React.ReactNode => {
    if (!output || typeof output !== 'object') {
      return renderValue(output);
    }

    // Handle different task types
    switch (taskType.toLowerCase()) {
      case 'researcher':
        return renderResearcherOutput(output);
      case 'writer':
        return renderWriterOutput(output);
      case 'critic':
        return renderCriticOutput(output);
      default:
        return renderGenericOutput(output);
    }
  };

  const renderResearcherOutput = (output: any): React.ReactNode => {
    return (
      <div className="space-y-4">
        {output.summary && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-gray-900 flex items-center">
              <Info className="h-4 w-4 mr-2 text-blue-500" />
              Research Summary
            </h4>
            <div className="bg-blue-50 p-3 rounded-md border border-blue-200">
              <p className="text-sm text-gray-700">{output.summary}</p>
            </div>
          </div>
        )}
        
        {output.sources && Array.isArray(output.sources) && output.sources.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-gray-900 flex items-center">
              <Link className="h-4 w-4 mr-2 text-green-500" />
              Sources Found ({output.sources.length})
            </h4>
            <div className="space-y-2">
              {output.sources.map((source: any, index: number) => (
                <div key={index} className="bg-green-50 p-3 rounded-md border border-green-200">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      {source.title && (
                        <h5 className="text-sm font-medium text-gray-900 mb-1">{source.title}</h5>
                      )}
                      {source.url && (
                        <a 
                          href={source.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-sm text-blue-600 hover:text-blue-800 underline"
                        >
                          {source.url}
                        </a>
                      )}
                      {source.description && (
                        <p className="text-sm text-gray-600 mt-1">{source.description}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {output.keyFindings && Array.isArray(output.keyFindings) && output.keyFindings.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-gray-900 flex items-center">
              <CheckCircle className="h-4 w-4 mr-2 text-green-500" />
              Key Findings ({output.keyFindings.length})
            </h4>
            <div className="space-y-2">
              {output.keyFindings.map((finding: any, index: number) => (
                <div key={index} className="bg-gray-50 p-3 rounded-md border">
                  <p className="text-sm text-gray-700">{finding}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Fallback for other properties */}
        {Object.keys(output).filter(key => !['summary', 'sources', 'keyFindings'].includes(key)).length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-gray-900">Additional Data</h4>
            {Object.entries(output)
              .filter(([key]) => !['summary', 'sources', 'keyFindings'].includes(key))
              .map(([key, value]) => (
                <div key={key} className="space-y-1">
                  <span className="text-sm font-medium text-gray-600">{key}:</span>
                  <div className="ml-4">{renderValue(value, key)}</div>
                </div>
              ))}
          </div>
        )}
      </div>
    );
  };

  const renderWriterOutput = (output: any): React.ReactNode => {
    return (
      <div className="space-y-4">
        {output.content && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-gray-900 flex items-center">
              <FileText className="h-4 w-4 mr-2 text-blue-500" />
              Generated Content
            </h4>
            <div className="bg-gray-50 p-4 rounded-md border">
              <div className="whitespace-pre-wrap text-sm text-gray-700">
                {output.content}
              </div>
            </div>
          </div>
        )}

        {output.structure && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-gray-900 flex items-center">
              <Code className="h-4 w-4 mr-2 text-purple-500" />
              Document Structure
            </h4>
            <div className="bg-purple-50 p-3 rounded-md border border-purple-200">
              <pre className="text-sm text-gray-700 whitespace-pre-wrap">
                {typeof output.structure === 'string' ? output.structure : JSON.stringify(output.structure, null, 2)}
              </pre>
            </div>
          </div>
        )}

        {/* Fallback for other properties */}
        {Object.keys(output).filter(key => !['content', 'structure'].includes(key)).length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-gray-900">Additional Data</h4>
            {Object.entries(output)
              .filter(([key]) => !['content', 'structure'].includes(key))
              .map(([key, value]) => (
                <div key={key} className="space-y-1">
                  <span className="text-sm font-medium text-gray-600">{key}:</span>
                  <div className="ml-4">{renderValue(value, key)}</div>
                </div>
              ))}
          </div>
        )}
      </div>
    );
  };

  const renderCriticOutput = (output: any): React.ReactNode => {
    return (
      <div className="space-y-4">
        {output.feedback && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-gray-900 flex items-center">
              <AlertCircle className="h-4 w-4 mr-2 text-yellow-500" />
              Feedback
            </h4>
            <div className="bg-yellow-50 p-3 rounded-md border border-yellow-200">
              <p className="text-sm text-gray-700">{output.feedback}</p>
            </div>
          </div>
        )}

        {output.suggestions && Array.isArray(output.suggestions) && output.suggestions.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-gray-900 flex items-center">
              <CheckCircle className="h-4 w-4 mr-2 text-green-500" />
              Suggestions ({output.suggestions.length})
            </h4>
            <div className="space-y-2">
              {output.suggestions.map((suggestion: any, index: number) => (
                <div key={index} className="bg-green-50 p-3 rounded-md border border-green-200">
                  <p className="text-sm text-gray-700">{suggestion}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {output.score && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-gray-900 flex items-center">
              <CheckCircle className="h-4 w-4 mr-2 text-blue-500" />
              Quality Score
            </h4>
            <div className="bg-blue-50 p-3 rounded-md border border-blue-200">
              <div className="flex items-center space-x-2">
                <span className="text-2xl font-bold text-blue-600">{output.score}</span>
                <span className="text-sm text-gray-600">out of 10</span>
              </div>
            </div>
          </div>
        )}

        {/* Fallback for other properties */}
        {Object.keys(output).filter(key => !['feedback', 'suggestions', 'score'].includes(key)).length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-gray-900">Additional Data</h4>
            {Object.entries(output)
              .filter(([key]) => !['feedback', 'suggestions', 'score'].includes(key))
              .map(([key, value]) => (
                <div key={key} className="space-y-1">
                  <span className="text-sm font-medium text-gray-600">{key}:</span>
                  <div className="ml-4">{renderValue(value, key)}</div>
                </div>
              ))}
          </div>
        )}
      </div>
    );
  };

  const renderGenericOutput = (output: any): React.ReactNode => {
    return (
      <div className="space-y-2">
        {Object.entries(output).map(([key, value]) => (
          <div key={key} className="space-y-1">
            <span className="text-sm font-medium text-gray-600">{key}:</span>
            <div className="ml-4">{renderValue(value, key)}</div>
          </div>
        ))}
      </div>
    );
  };

  if (showRaw) {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-600">Raw JSON Data</span>
          <button
            onClick={() => copyToClipboard(JSON.stringify(output, null, 2))}
            className="inline-flex items-center px-2 py-1 text-xs text-gray-600 hover:text-gray-800"
          >
            <Copy className="h-3 w-3 mr-1" />
            Copy JSON
          </button>
        </div>
        <pre className="whitespace-pre-wrap text-xs text-gray-700 bg-gray-50 p-3 rounded border overflow-auto max-h-64">
          {JSON.stringify(output, null, 2)}
        </pre>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-600">Formatted Output</span>
        <button
          onClick={() => copyToClipboard(JSON.stringify(output, null, 2))}
          className="inline-flex items-center px-2 py-1 text-xs text-gray-600 hover:text-gray-800"
        >
          <Copy className="h-3 w-3 mr-1" />
          Copy JSON
        </button>
      </div>
      <div className="bg-white p-3 rounded border">
        {renderTaskSpecificOutput(output)}
      </div>
    </div>
  );
};
