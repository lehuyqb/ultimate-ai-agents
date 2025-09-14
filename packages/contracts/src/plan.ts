import { z } from 'zod';
import { TaskSchema } from './task';

export const ExecutionConfigSchema = z.object({
  maxDepth: z.number().min(1).max(5).default(3),
  maxChildren: z.number().min(1).max(10).default(5),
  globalBudgetUSD: z.number().min(0.50).max(3.00).default(2.00), // Updated max to 3.0 as per requirements
  timeoutSec: z.number().min(60).max(3600).default(1800),
  retryPolicy: z.object({
    maxRetries: z.number().min(0).max(3).default(1),
    backoff: z.enum(['linear', 'exponential']).default('exponential'),
  }),
});

export const FinalAggregationSchema = z.object({
  strategy: z.union([
    z.string().regex(/^take_finalReport_from_task.*/),
    z.string().regex(/^take_reviewedReport_from_task.*/),
    z.enum(['merge_text', 'dedup'])
  ]),
  taskId: z.string().optional(), // For take_finalReport_from_task
  mergeRules: z.record(z.any()).optional(),
});

// New schemas for role-aware system

export const AgentArchetypeSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  skills: z.array(z.string()),
  tools: z.array(z.string()),
});

export const AgentPromptSchema = z.object({
  id: z.string(),
  archetypeId: z.string(),
  agentType: z.string(), // The specific agent type (e.g., "marketer", "researcher")
  systemPrompt: z.string(),
  inputSchema: z.any(), // Zod schema
  outputSchema: z.any(), // Zod schema
  variables: z.record(z.any()),
  version: z.number().default(1),
});

export const ConversationHintSchema = z.object({
  text: z.string(),
  action: z.string().optional(), // Optional action to take
  confidence: z.number().min(0).max(1).default(0.8),
});

export const MissingInformationSchema = z.object({
  category: z.string(),
  question: z.string().optional(),
  description: z.string().optional(),
  importance: z.enum(['critical', 'important', 'optional']),
  examples: z.array(z.string()).optional(),
});

export const PlannerOutputSchema = z.object({
  plan: z.array(TaskSchema),
  executionConfig: ExecutionConfigSchema,
  finalAggregation: FinalAggregationSchema,
  agentPrompts: z.array(AgentPromptSchema).optional(), // New: role-aware prompts (optional)
  conversationHints: z.array(ConversationHintSchema).optional(), // New: interactive hints
  summary: z.string().optional(), // New: conversational summary
  missingInformation: z.array(MissingInformationSchema).optional(), // New: missing information details
  needsMoreInformation: z.boolean().optional(), // New: flag indicating if more info is needed
  isSimpleAnswer: z.boolean().optional(), // New: flag indicating if this is a direct answer to a simple question
  isChatbotResponse: z.boolean().optional(), // New: flag indicating if this is a chatbot response about capabilities
}).passthrough(); // Allow additional properties

export const PlanSchema = z.object({
  plan: z.array(TaskSchema),
  executionConfig: ExecutionConfigSchema,
  finalAggregation: FinalAggregationSchema,
});

// Conversation schemas

export const ConversationSchema = z.object({
  id: z.string(),
  title: z.string().optional(),
  status: z.enum(['ACTIVE', 'ARCHIVED', 'DELETED']).default('ACTIVE'),
  metadata: z.record(z.any()).optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const TurnSchema = z.object({
  id: z.string(),
  conversationId: z.string(),
  role: z.enum([
    'USER',
    'ASSISTANT', 
    'AGENT_RESEARCHER',
    'AGENT_WRITER',
    'AGENT_CRITIC',
    'AGENT_MARKETER',
    'AGENT_PROJECT_MANAGER',
    'AGENT_ENGINEER',
    'AGENT_DESIGNER',
    'AGENT_ANALYST'
  ]),
  content: z.string(),
  metadata: z.record(z.any()).optional(),
  artifacts: z.record(z.any()).optional(), // Attached artifacts (run results, etc.)
  createdAt: z.date(),
});

export const CreateTurnRequestSchema = z.object({
  content: z.string().min(1),
  metadata: z.record(z.any()).optional(),
});

export const CreateTurnResponseSchema = z.object({
  turn: TurnSchema,
  runId: z.string(),
  status: z.string(),
});

export type Plan = z.infer<typeof PlanSchema>;
export type ExecutionConfig = z.infer<typeof ExecutionConfigSchema>;
export type FinalAggregation = z.infer<typeof FinalAggregationSchema>;
export type AgentArchetype = z.infer<typeof AgentArchetypeSchema>;
export type AgentPrompt = z.infer<typeof AgentPromptSchema>;
export type ConversationHint = z.infer<typeof ConversationHintSchema>;
export type MissingInformation = z.infer<typeof MissingInformationSchema>;
export type PlannerOutput = z.infer<typeof PlannerOutputSchema>;
export type Conversation = z.infer<typeof ConversationSchema>;
export type Turn = z.infer<typeof TurnSchema>;
export type CreateTurnRequest = z.infer<typeof CreateTurnRequestSchema>;
export type CreateTurnResponse = z.infer<typeof CreateTurnResponseSchema>;
