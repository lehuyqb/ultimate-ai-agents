import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 600000, // Increased from 30 seconds to 60 seconds
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for logging
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    console.log(`API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('API Response Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export interface OrchestrateRequest {
  goal: string;
  budgetUSD?: number;
  maxDepth?: number;
  maxChildren?: number;
}

export interface OrchestrateResponse {
  runId: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  message: string;
}

export interface RunDetails {
  id: string;
  goal: string;
  status: string;
  budgetUSD: number;
  totalCost: number;
  totalTokens: number;
  startedAt: string;
  finishedAt?: string;
  taskCount: number;
  completedTasks: number;
}

export interface TaskDetails {
  id: string;
  type: string;
  description: string;
  status: string;
  budgetUSD: number;
  tools: string[];
  deps: string[];
  payload?: any;
  promptId?: string;
  result?: {
    ok: boolean;
    cost: number;
    tokens: number;
    startedAt: string;
    finishedAt?: string;
    error?: string;
  };
}

export interface RunResult {
  runId: string;
  status: string;
  finalOutput?: string;
  taskResults: [string, any][];
  metadata: {
    totalCost: number;
    totalTokens: number;
    taskCount: number;
    completedTasks: number;
    agentPrompts?: any[];
    conversationHints?: any[];
    conversationalSummary?: string;
    validationResults?: any;
    validationErrors?: any[];
  };
}

export interface AgentArchetype {
  id: string;
  name: string;
  description: string;
  skills: string[];
  tools: string[];
}

export interface PromptTemplate {
  id: string;
  archetypeId: string;
  title: string;
  systemPrompt: string;
  inputSchema: any;
  outputSchema: any;
  variables: any;
  hash: string;
  version: number;
  scoreQuality: number;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
  archetype: AgentArchetype;
}

export interface Conversation {
  id: string;
  title?: string;
  status: string;
  createdAt: string;
  turns: Turn[];
}

export interface Turn {
  id: string;
  role: 'USER' | 'ASSISTANT' | 'AGENT_RESEARCHER' | 'AGENT_WRITER' | 'AGENT_CRITIC' | 'AGENT_MARKETER' | 'AGENT_PROJECT_MANAGER' | 'AGENT_ENGINEER' | 'AGENT_DESIGNER' | 'AGENT_ANALYST';
  content: string;
  metadata?: any;
  artifacts?: any;
  createdAt: string;
}

export const orchestrateApi = {
  async createRun(request: OrchestrateRequest): Promise<OrchestrateResponse> {
    const response = await api.post('/orchestrate', request);
    return response.data;
  },

  async getRunStatus(runId: string): Promise<OrchestrateResponse> {
    const response = await api.get(`/orchestrate/runs/${runId}/status`);
    return response.data;
  },

  async getRunResults(runId: string): Promise<RunResult> {
    const response = await api.get(`/orchestrate/runs/${runId}/result`);
    return response.data;
  },

  async getRunTasks(runId: string): Promise<{ runId: string; status: string; tasks: TaskDetails[] }> {
    const response = await api.get(`/orchestrate/runs/${runId}/tasks`);
    return response.data;
  },

  async getAllRuns(): Promise<{ runs: RunDetails[]; count: number }> {
    const response = await api.get('/orchestrate/runs');
    return response.data;
  },

  async startDemoSimulation(runId: string): Promise<{ message: string }> {
    const response = await api.post(`/orchestrate/${runId}/demo`);
    return response.data;
  },

  async deleteRun(runId: string): Promise<{ message: string }> {
    const response = await api.delete(`/orchestrate/runs/${runId}`);
    return response.data;
  },

  // Prompt API functions
  async getPromptTemplates(): Promise<PromptTemplate[]> {
    const response = await api.get('/prompts/templates');
    return response.data;
  },

  async getPromptArchetypes(): Promise<AgentArchetype[]> {
    const response = await api.get('/prompts/archetypes');
    return response.data;
  },

  async getPromptTemplate(id: string): Promise<PromptTemplate> {
    const response = await api.get(`/prompts/templates/${id}`);
    return response.data;
  },

  async createPromptTemplate(template: Partial<PromptTemplate>): Promise<PromptTemplate> {
    const response = await api.post('/prompts/templates', template);
    return response.data;
  },

  async updatePromptTemplate(id: string, template: Partial<PromptTemplate>): Promise<PromptTemplate> {
    const response = await api.put(`/prompts/templates/${id}`, template);
    return response.data;
  },

  async deletePromptTemplate(id: string): Promise<{ message: string }> {
    const response = await api.delete(`/prompts/templates/${id}`);
    return response.data;
  },

  // Conversation API functions
  async getConversations(): Promise<Conversation[]> {
    const response = await api.get('/conversations');
    return response.data.data;
  },

  async getConversation(conversationId: string): Promise<Conversation> {
    const response = await api.get(`/conversations/${conversationId}`);
    return response.data.data;
  },

  async getConversationTurns(conversationId: string): Promise<Turn[]> {
    const response = await api.get(`/conversations/${conversationId}/turns`);
    return response.data.data;
  },

  async createConversation(title?: string): Promise<Conversation> {
    const response = await api.post('/conversations', { title });
    return response.data.data;
  },

  async createTurn(conversationId: string, turn: { role: string; content: string }): Promise<any> {
    const response = await api.post(`/conversations/${conversationId}/turns`, turn);
    return response.data;
  },

  async archiveConversation(conversationId: string): Promise<{ message: string }> {
    const response = await api.put(`/conversations/${conversationId}/archive`);
    return response.data;
  },

  async deleteConversation(conversationId: string): Promise<{ message: string }> {
    const response = await api.delete(`/conversations/${conversationId}`);
    return response.data;
  },
};

export default api;
