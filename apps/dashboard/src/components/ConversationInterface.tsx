import React, { useState, useEffect, useRef } from 'react';
import { Send, Bot, User, Loader2, MessageSquare, Plus } from 'lucide-react';
import { io, Socket } from 'socket.io-client';
import { orchestrateApi, Conversation, Turn } from '../services/api';
import { PlanDisplay } from './PlanDisplay';
import { TaskDetailsModal } from './TaskDetailsModal';
import { MissingInformationDisplay } from './MissingInformationDisplay';


interface ConversationInterfaceProps {
  conversationId?: string;
  onConversationChange?: (conversationId: string) => void;
}

export const ConversationInterface: React.FC<ConversationInterfaceProps> = ({
  conversationId,
  onConversationChange
}) => {
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize WebSocket connection
  useEffect(() => {
    const newSocket = io('http://localhost:3000');
    
    newSocket.on('connect', () => {
      setIsConnected(true);
      console.log('Connected to WebSocket');
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
      console.log('Disconnected from WebSocket');
    });

    // Listen for conversation events
    newSocket.on('conversation:turn:added', (data) => {
      if (data.conversationId === conversationId) {
        fetchConversation();
      }
    });

    newSocket.on('conversation:run:started', (data) => {
      if (data.conversationId === conversationId) {
        console.log('Run started:', data);
      }
    });

    newSocket.on('conversation:run:completed', (data) => {
      if (data.conversationId === conversationId) {
        console.log('Run completed:', data);
        fetchConversation();
      }
    });

    newSocket.on('conversation:agent:response', (data) => {
      if (data.conversationId === conversationId) {
        console.log('Agent response:', data);
      }
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, [conversationId]);

  // Subscribe to conversation when it changes and fetch initial data
  useEffect(() => {
    if (socket && conversationId) {
      socket.emit('subscribe:conversation', conversationId);
      fetchConversation(); // Fetch conversation when conversationId changes
    }
  }, [socket, conversationId]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation?.turns]);

  const fetchConversation = async () => {
    if (!conversationId) return;
    
    try {
      const turns = await orchestrateApi.getConversationTurns(conversationId);
      const conversationData = await orchestrateApi.getConversation(conversationId);
      setConversation({
        ...conversationData,
        turns: turns || []
      });
    } catch (error) {
      console.error('Failed to fetch conversation:', error);
    }
  };

  const createNewConversation = async () => {
    try {
      const conversation = await orchestrateApi.createConversation('New Conversation');
      onConversationChange?.(conversation.id);
    } catch (error) {
      console.error('Failed to create conversation:', error);
    }
  };

  const sendMessage = async () => {
    if (!message || !message.trim() || !conversationId || isLoading) return;

    setIsLoading(true);
    const userMessage = message.trim();
    setMessage('');

    try {
      await orchestrateApi.createTurn(conversationId, {
        role: 'USER',
        content: userMessage,
      });
      // The WebSocket will handle updating the conversation
      await fetchConversation();
    } catch (error) {
      console.error('Failed to send message:', error);
      setMessage(userMessage); // Restore message on error
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'USER':
        return <User className="w-4 h-4" />;
      case 'ASSISTANT':
        return <Bot className="w-4 h-4" />;
      default:
        return <Bot className="w-4 h-4" />;
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'USER':
        return 'bg-blue-100 text-blue-800';
      case 'ASSISTANT':
        return 'bg-gray-100 text-gray-800';
      case 'AGENT_RESEARCHER':
        return 'bg-green-100 text-green-800';
      case 'AGENT_WRITER':
        return 'bg-purple-100 text-purple-800';
      case 'AGENT_CRITIC':
        return 'bg-red-100 text-red-800';
      case 'AGENT_MARKETER':
        return 'bg-yellow-100 text-yellow-800';
      case 'AGENT_PROJECT_MANAGER':
        return 'bg-indigo-100 text-indigo-800';
      case 'AGENT_ENGINEER':
        return 'bg-orange-100 text-orange-800';
      case 'AGENT_DESIGNER':
        return 'bg-pink-100 text-pink-800';
      case 'AGENT_ANALYST':
        return 'bg-cyan-100 text-cyan-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatRoleName = (role: string) => {
    return role.replace('AGENT_', '').toLowerCase().replace(/_/g, ' ');
  };

  const handleTaskClick = (task: any) => {
    setSelectedTask(task);
    setIsTaskModalOpen(true);
  };

  const closeTaskModal = () => {
    setIsTaskModalOpen(false);
    setSelectedTask(null);
  };

  const handleQuestionClick = (question: string) => {
    setMessage(question || '');
  };

  if (!conversationId) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-gray-50">
        <MessageSquare className="w-16 h-16 text-gray-400 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Start a Conversation</h3>
        <p className="text-gray-500 mb-6 text-center max-w-md">
          Begin a new conversation with the AI agents to get help with your projects and tasks.
        </p>
        <button
          onClick={createNewConversation}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Conversation
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            {conversation?.title || 'Conversation'}
          </h2>
          <div className="flex items-center mt-1">
            <div className={`w-2 h-2 rounded-full mr-2 ${isConnected ? 'bg-green-400' : 'bg-red-400'}`} />
            <span className="text-sm text-gray-500">
              {isConnected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
        </div>
        <button
          onClick={createNewConversation}
          className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          <Plus className="w-4 h-4 mr-1" />
          New
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {(conversation?.turns || []).map((turn) => (
          <div
            key={turn.id}
            className={`flex ${turn.role === 'USER' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                turn.role === 'USER'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-900'
              }`}
            >
              <div className="flex items-center mb-1">
                {getRoleIcon(turn.role)}
                <span className={`ml-2 text-xs font-medium ${getRoleColor(turn.role)} px-2 py-1 rounded`}>
                  {formatRoleName(turn.role)}
                </span>
              </div>
              <div className="text-sm whitespace-pre-wrap">{turn.content}</div>
              {turn.artifacts && turn.artifacts.isChatbotResponse && (
                <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <span className="text-sm font-medium text-blue-800">Chatbot Response</span>
                  </div>
                  <p className="text-sm text-blue-700">This is information about my capabilities and how I can help you.</p>
                </div>
              )}
              {turn.artifacts && turn.artifacts.isSimpleAnswer && !turn.artifacts.isChatbotResponse && (
                <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-sm font-medium text-green-800">Direct Answer</span>
                  </div>
                  <p className="text-sm text-green-700">This was answered directly without creating a plan.</p>
                </div>
              )}
              {turn.artifacts && turn.artifacts.needsMoreInformation && turn.artifacts.missingInformation && (
                <div className="mt-3">
                  <MissingInformationDisplay 
                    missingInformation={turn.artifacts.missingInformation}
                    directQuestion={turn.artifacts.directQuestion}
                    onQuestionClick={handleQuestionClick}
                  />
                </div>
              )}
              {turn.artifacts && turn.artifacts.plan && !turn.artifacts.needsMoreInformation && !turn.artifacts.isSimpleAnswer && !turn.artifacts.isChatbotResponse && (
                <div className="mt-3">
                  <PlanDisplay 
                    plan={turn.artifacts.plan} 
                    onTaskClick={handleTaskClick}
                  />
                </div>
              )}
              {turn.artifacts && !turn.artifacts.plan && !turn.artifacts.needsMoreInformation && !turn.artifacts.isSimpleAnswer && !turn.artifacts.isChatbotResponse && (
                <div className="mt-2 p-2 bg-gray-50 rounded text-xs">
                  <strong>Artifacts:</strong>
                  <pre className="mt-1 text-xs overflow-x-auto">
                    {JSON.stringify(turn.artifacts, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 text-gray-900 max-w-xs lg:max-w-md px-4 py-2 rounded-lg">
              <div className="flex items-center">
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                <span className="text-sm">AI is thinking...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 p-4">
        <div className="flex space-x-2">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value || '')}
            onKeyPress={handleKeyPress}
            placeholder="Type your message..."
            className="flex-1 resize-none border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            rows={2}
            disabled={isLoading}
          />
          <button
            onClick={sendMessage}
            disabled={!message || !message.trim() || isLoading}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Task Details Modal */}
      <TaskDetailsModal
        task={selectedTask}
        isOpen={isTaskModalOpen}
        onClose={closeTaskModal}
      />
    </div>
  );
};
