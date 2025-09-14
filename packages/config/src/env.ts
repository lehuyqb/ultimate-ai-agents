import { registerAs } from '@nestjs/config';
import { z } from 'zod';

const envSchema = z.object({
  // Database
  DATABASE_URL: z.string().url(),
  
  // Redis & BullMQ
  REDIS_URL: z.string().url().default('redis://localhost:6379'),
  QUEUE_PREFIX: z.string().default('ultimate-ai'),
  
  // OpenAI
  OPENAI_API_KEY: z.string().min(1),
  OPENAI_MODEL: z.string().default('gpt-4-turbo-preview'),
  
  // System Configuration
  GLOBAL_BUDGET_USD: z.string().transform(val => parseFloat(val)).pipe(z.number().min(0.50).max(50.00)).default('10.00'),
  MAX_DEPTH: z.string().transform(val => parseInt(val)).pipe(z.number().min(1).max(5)).default('3'),
  MAX_CHILDREN: z.string().transform(val => parseInt(val)).pipe(z.number().min(1).max(10)).default('5'),
  DOMAIN_ALLOWLIST: z.string().default('wikipedia.org,arxiv.org,github.com,stackoverflow.com'),
  
  // Logging
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  
  // API Configuration
  API_PORT: z.string().transform(val => parseInt(val)).pipe(z.number().min(1).max(65535)).default('3000'),
  API_URL: z.string().url().default('http://localhost:3000'),
  ORCHESTRATOR_PORT: z.string().transform(val => parseInt(val)).pipe(z.number().min(1).max(65535)).default('3001'),
  ORCHESTRATOR_URL: z.string().url().optional(),
  WORKER_RESEARCHER_PORT: z.string().transform(val => parseInt(val)).pipe(z.number().min(1).max(65535)).default('3002'),
  WORKER_WRITER_PORT: z.string().transform(val => parseInt(val)).pipe(z.number().min(1).max(65535)).default('3003'),
  WORKER_CRITIC_PORT: z.string().transform(val => parseInt(val)).pipe(z.number().min(1).max(65535)).default('3004'),
});

export type EnvConfig = z.infer<typeof envSchema>;

export const envConfig = registerAs('env', (): EnvConfig => {
  try {
    return envSchema.parse(process.env);
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Environment validation failed:');
      error.errors.forEach(err => {
        console.error(`  ${err.path.join('.')}: ${err.message}`);
      });
    }
    throw new Error('Invalid environment configuration');
  }
});

export const databaseConfig = registerAs('database', () => ({
  url: process.env.DATABASE_URL,
}));

export const redisConfig = registerAs('redis', () => ({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
  queuePrefix: process.env.QUEUE_PREFIX || 'ultimate-ai',
}));

export const openaiConfig = registerAs('openai', () => ({
  apiKey: process.env.OPENAI_API_KEY,
  model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
}));

export const systemConfig = registerAs('system', () => ({
  globalBudgetUSD: parseFloat(process.env.GLOBAL_BUDGET_USD || '10.00'),
  maxDepth: parseInt(process.env.MAX_DEPTH || '3'),
  maxChildren: parseInt(process.env.MAX_CHILDREN || '5'),
  domainAllowlist: (process.env.DOMAIN_ALLOWLIST || 'wikipedia.org,arxiv.org,github.com,stackoverflow.com').split(',').map(d => d.trim()),
}));

export const loggingConfig = registerAs('logging', () => ({
  level: process.env.LOG_LEVEL || 'info',
  nodeEnv: process.env.NODE_ENV || 'development',
}));

export const apiConfig = registerAs('api', () => ({
  port: parseInt(process.env.API_PORT || '3000'),
  url: process.env.API_URL || 'http://localhost:3000',
  orchestratorPort: parseInt(process.env.ORCHESTRATOR_PORT || '3001'),
  orchestratorUrl: process.env.ORCHESTRATOR_URL || `http://localhost:${parseInt(process.env.ORCHESTRATOR_PORT || '3001')}`,
  workerResearcherPort: parseInt(process.env.WORKER_RESEARCHER_PORT || '3002'),
  workerWriterPort: parseInt(process.env.WORKER_WRITER_PORT || '3003'),
  workerCriticPort: parseInt(process.env.WORKER_CRITIC_PORT || '3004'),
}));
