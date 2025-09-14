import { z } from 'zod';
import { Plan } from '@ultimate-ai-agents/contracts';

export const OrchestrateRequestSchema = z.object({
  goal: z.string().min(1).max(1000),
  plan: z.any().optional(), // Plan schema from contracts
  budgetUSD: z.number().min(0.50).max(50.00).optional(),
  maxDepth: z.number().min(1).max(5).optional(),
  maxChildren: z.number().min(1).max(10).optional(),
});

export const OrchestrateResponseSchema = z.object({
  runId: z.string(),
  status: z.enum(['PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED']),
  message: z.string(),
});

export type OrchestrateRequest = z.infer<typeof OrchestrateRequestSchema>;
export type OrchestrateResponse = z.infer<typeof OrchestrateResponseSchema>;
