import React from 'react';
import { 
  AlertCircle, 
  HelpCircle, 
  Lightbulb, 
  ChevronDown, 
  ChevronRight,
  CheckCircle,
  AlertTriangle,
  Info
} from 'lucide-react';

interface MissingInformation {
  category: string;
  question?: string;
  description?: string;
  importance: 'critical' | 'important' | 'optional';
  examples?: string[];
}

interface MissingInformationDisplayProps {
  missingInformation: MissingInformation[];
  directQuestion?: string;
  onQuestionClick?: (question: string) => void;
}

export const MissingInformationDisplay: React.FC<MissingInformationDisplayProps> = ({ 
  missingInformation, 
  directQuestion,
  onQuestionClick 
}) => {
  const [expandedCategories, setExpandedCategories] = React.useState<Set<string>>(new Set());

  const toggleCategory = (category: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(category)) {
      newExpanded.delete(category);
    } else {
      newExpanded.add(category);
    }
    setExpandedCategories(newExpanded);
  };

  const getImportanceIcon = (importance: string) => {
    switch (importance) {
      case 'critical':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      case 'important':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'optional':
        return <Info className="w-4 h-4 text-blue-500" />;
      default:
        return <HelpCircle className="w-4 h-4 text-gray-500" />;
    }
  };

  const getImportanceColor = (importance: string) => {
    switch (importance) {
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'important':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'optional':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'scope & requirements':
        return <CheckCircle className="w-4 h-4 text-blue-500" />;
      case 'context & domain':
        return <Lightbulb className="w-4 h-4 text-green-500" />;
      case 'constraints':
        return <AlertTriangle className="w-4 h-4 text-orange-500" />;
      case 'success criteria':
        return <CheckCircle className="w-4 h-4 text-purple-500" />;
      case 'audience & format':
        return <HelpCircle className="w-4 h-4 text-pink-500" />;
      case 'quality & standards':
        return <CheckCircle className="w-4 h-4 text-indigo-500" />;
      case 'technical details':
        return <Lightbulb className="w-4 h-4 text-cyan-500" />;
      default:
        return <HelpCircle className="w-4 h-4 text-gray-500" />;
    }
  };

  // Group missing information by category
  const groupedInformation = missingInformation.reduce((acc, info) => {
    if (!acc[info.category]) {
      acc[info.category] = [];
    }
    acc[info.category].push(info);
    return acc;
  }, {} as Record<string, MissingInformation[]>);

  // Sort categories by importance (critical first)
  const sortedCategories = Object.keys(groupedInformation).sort((a, b) => {
    const aHasCritical = groupedInformation[a].some(info => info.importance === 'critical');
    const bHasCritical = groupedInformation[b].some(info => info.importance === 'critical');
    
    if (aHasCritical && !bHasCritical) return -1;
    if (!aHasCritical && bHasCritical) return 1;
    
    const aHasImportant = groupedInformation[a].some(info => info.importance === 'important');
    const bHasImportant = groupedInformation[b].some(info => info.importance === 'important');
    
    if (aHasImportant && !bHasImportant) return -1;
    if (!aHasImportant && bHasImportant) return 1;
    
    return a.localeCompare(b);
  });

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center space-x-2">
        <AlertCircle className="w-5 h-5 text-amber-600" />
        <h3 className="text-lg font-semibold text-amber-800">More Information Needed</h3>
      </div>
      
      {/* Direct Question */}
      {directQuestion && (
        <div className="bg-white border border-amber-200 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <HelpCircle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-amber-800 font-medium mb-2">Please provide more details:</p>
              <p className="text-gray-800 mb-3">{directQuestion}</p>
              {onQuestionClick && (
                <button
                  onClick={() => onQuestionClick(directQuestion)}
                  className="text-sm text-amber-600 hover:text-amber-800 underline"
                >
                  Use this question
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      
      {!directQuestion && (
        <p className="text-sm text-amber-700">
          To create an effective plan, I need some additional information. Please provide details for the following areas:
        </p>
      )}

      {/* Categories */}
      <div className="space-y-3">
        {sortedCategories.map((category) => {
          const categoryInfo = groupedInformation[category];
          const isExpanded = expandedCategories.has(category);
          const hasCritical = categoryInfo.some(info => info.importance === 'critical');
          const hasImportant = categoryInfo.some(info => info.importance === 'important');
          
          return (
            <div key={category} className="border border-amber-200 rounded-lg">
              {/* Category Header */}
              <button
                onClick={() => toggleCategory(category)}
                className="w-full flex items-center justify-between p-3 text-left hover:bg-amber-100 transition-colors"
              >
                <div className="flex items-center space-x-3">
                  {getCategoryIcon(category)}
                  <div>
                    <h4 className="font-medium text-amber-800">{category}</h4>
                    <p className="text-xs text-amber-600">
                      {categoryInfo.length} question{categoryInfo.length !== 1 ? 's' : ''}
                      {hasCritical && ' • Critical information needed'}
                      {hasImportant && !hasCritical && ' • Important information needed'}
                    </p>
                  </div>
                </div>
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4 text-amber-600" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-amber-600" />
                )}
              </button>

              {/* Category Content */}
              {isExpanded && (
                <div className="border-t border-amber-200 p-3 space-y-3">
                  {categoryInfo.map((info, index) => (
                    <div key={index} className="bg-white rounded-lg p-3 border border-amber-100">
                      <div className="flex items-start space-x-3">
                        <div className="flex-shrink-0 mt-0.5">
                          {getImportanceIcon(info.importance)}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <span className={`px-2 py-1 text-xs font-medium rounded-full border ${getImportanceColor(info.importance)}`}>
                              {info.importance}
                            </span>
                          </div>
                          
                          <p className="text-sm text-gray-800 mb-2">{info.question || info.description}</p>
                          
                          {info.examples && info.examples.length > 0 && (
                            <div className="mt-2">
                              <p className="text-xs font-medium text-gray-600 mb-1">Examples:</p>
                              <ul className="text-xs text-gray-600 space-y-1">
                                {info.examples.map((example, exampleIndex) => (
                                  <li key={exampleIndex} className="flex items-start space-x-1">
                                    <span className="text-amber-500 mt-0.5">•</span>
                                    <span>{example}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          
                          {onQuestionClick && (
                            <button
                              onClick={() => onQuestionClick(info.question || info.description || '')}
                              className="mt-2 text-xs text-amber-600 hover:text-amber-800 underline"
                            >
                              Use this question
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="bg-amber-100 rounded-lg p-3">
        <p className="text-xs text-amber-800">
          <strong>Tip:</strong> The more specific information you provide, the better I can create an effective plan for your needs.
        </p>
      </div>
    </div>
  );
};
