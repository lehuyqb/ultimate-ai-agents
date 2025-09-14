"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.apiConfig = exports.loggingConfig = exports.systemConfig = exports.openaiConfig = exports.redisConfig = exports.databaseConfig = exports.envConfig = void 0;
const config_1 = require("@nestjs/config");
const zod_1 = require("zod");
const envSchema = zod_1.z.object({
    // Database
    DATABASE_URL: zod_1.z.string().url(),
    // Redis & BullMQ
    REDIS_URL: zod_1.z.string().url().default('redis://localhost:6379'),
    QUEUE_PREFIX: zod_1.z.string().default('ultimate-ai'),
    // OpenAI
    OPENAI_API_KEY: zod_1.z.string().min(1),
    OPENAI_MODEL: zod_1.z.string().default('gpt-4-turbo-preview'),
    // System Configuration
    GLOBAL_BUDGET_USD: zod_1.z.string().transform(val => parseFloat(val)).pipe(zod_1.z.number().min(0.50).max(50.00)).default('10.00'),
    MAX_DEPTH: zod_1.z.string().transform(val => parseInt(val)).pipe(zod_1.z.number().min(1).max(5)).default('3'),
    MAX_CHILDREN: zod_1.z.string().transform(val => parseInt(val)).pipe(zod_1.z.number().min(1).max(10)).default('5'),
    DOMAIN_ALLOWLIST: zod_1.z.string().default('wikipedia.org,arxiv.org,github.com,stackoverflow.com'),
    // Logging
    LOG_LEVEL: zod_1.z.enum(['debug', 'info', 'warn', 'error']).default('info'),
    NODE_ENV: zod_1.z.enum(['development', 'production', 'test']).default('development'),
    // API Configuration
    API_PORT: zod_1.z.string().transform(val => parseInt(val)).pipe(zod_1.z.number().min(1).max(65535)).default('3000'),
    ORCHESTRATOR_PORT: zod_1.z.string().transform(val => parseInt(val)).pipe(zod_1.z.number().min(1).max(65535)).default('3001'),
    WORKER_RESEARCHER_PORT: zod_1.z.string().transform(val => parseInt(val)).pipe(zod_1.z.number().min(1).max(65535)).default('3002'),
    WORKER_WRITER_PORT: zod_1.z.string().transform(val => parseInt(val)).pipe(zod_1.z.number().min(1).max(65535)).default('3003'),
    WORKER_CRITIC_PORT: zod_1.z.string().transform(val => parseInt(val)).pipe(zod_1.z.number().min(1).max(65535)).default('3004'),
});
exports.envConfig = (0, config_1.registerAs)('env', () => {
    try {
        return envSchema.parse(process.env);
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            console.error('Environment validation failed:');
            error.errors.forEach(err => {
                console.error(`  ${err.path.join('.')}: ${err.message}`);
            });
        }
        throw new Error('Invalid environment configuration');
    }
});
exports.databaseConfig = (0, config_1.registerAs)('database', () => ({
    url: process.env.DATABASE_URL,
}));
exports.redisConfig = (0, config_1.registerAs)('redis', () => ({
    url: process.env.REDIS_URL || 'redis://localhost:6379',
    queuePrefix: process.env.QUEUE_PREFIX || 'ultimate-ai',
}));
exports.openaiConfig = (0, config_1.registerAs)('openai', () => ({
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
}));
exports.systemConfig = (0, config_1.registerAs)('system', () => ({
    globalBudgetUSD: parseFloat(process.env.GLOBAL_BUDGET_USD || '10.00'),
    maxDepth: parseInt(process.env.MAX_DEPTH || '3'),
    maxChildren: parseInt(process.env.MAX_CHILDREN || '5'),
    domainAllowlist: (process.env.DOMAIN_ALLOWLIST || 'wikipedia.org,arxiv.org,github.com,stackoverflow.com').split(',').map(d => d.trim()),
}));
exports.loggingConfig = (0, config_1.registerAs)('logging', () => ({
    level: process.env.LOG_LEVEL || 'info',
    nodeEnv: process.env.NODE_ENV || 'development',
}));
exports.apiConfig = (0, config_1.registerAs)('api', () => ({
    port: parseInt(process.env.API_PORT || '3000'),
    orchestratorPort: parseInt(process.env.ORCHESTRATOR_PORT || '3001'),
    workerResearcherPort: parseInt(process.env.WORKER_RESEARCHER_PORT || '3002'),
    workerWriterPort: parseInt(process.env.WORKER_WRITER_PORT || '3003'),
    workerCriticPort: parseInt(process.env.WORKER_CRITIC_PORT || '3004'),
}));
