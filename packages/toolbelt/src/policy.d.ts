export interface PolicyConfig {
    maxDepth: number;
    maxChildren: number;
    globalBudgetUSD: number;
    domainAllowlist: string[];
    maxConcurrentTasks: number;
    maxRetries: number;
    timeoutSec: number;
}
export declare class PolicyEnforcer {
    private config;
    constructor(config?: Partial<PolicyConfig>);
    private parseDomainAllowlist;
    validateDepth(depth: number): {
        allowed: boolean;
        reason?: string;
    };
    validateChildrenCount(count: number): {
        allowed: boolean;
        reason?: string;
    };
    validateBudget(currentCost: number, additionalCost: number): {
        allowed: boolean;
        reason?: string;
    };
    validateDomain(url: string): {
        allowed: boolean;
        reason?: string;
    };
    validateRetries(attemptCount: number): {
        allowed: boolean;
        reason?: string;
    };
    validateTimeout(timeoutSec: number): {
        allowed: boolean;
        reason?: string;
    };
    validateConcurrency(currentTasks: number): {
        allowed: boolean;
        reason?: string;
    };
    validateTask(task: any): {
        allowed: boolean;
        reasons: string[];
    };
    getConfig(): PolicyConfig;
}
export declare class SecurityPolicy {
    private static readonly FORBIDDEN_PATTERNS;
    private static readonly FORBIDDEN_DOMAINS;
    static validateInput(input: string): {
        allowed: boolean;
        reason?: string;
    };
    static validateUrl(url: string): {
        allowed: boolean;
        reason?: string;
    };
    static sanitizeInput(input: string): string;
}
export declare class RateLimiter {
    private requests;
    private readonly windowMs;
    private readonly maxRequests;
    constructor(windowMs?: number, maxRequests?: number);
    isAllowed(identifier: string): {
        allowed: boolean;
        remaining: number;
        resetTime: number;
    };
    clear(): void;
}
