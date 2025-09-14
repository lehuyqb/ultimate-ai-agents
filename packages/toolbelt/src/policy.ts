export interface PolicyConfig {
  maxDepth: number;
  maxChildren: number;
  globalBudgetUSD: number;
  domainAllowlist: string[];
  maxConcurrentTasks: number;
  maxRetries: number;
  timeoutSec: number;
}

export class PolicyEnforcer {
  private config: PolicyConfig;

  constructor(config: Partial<PolicyConfig> = {}) {
    this.config = {
      maxDepth: parseInt(process.env.MAX_DEPTH || '3'),
      maxChildren: parseInt(process.env.MAX_CHILDREN || '5'),
      globalBudgetUSD: parseFloat(process.env.GLOBAL_BUDGET_USD || '10.00'),
      domainAllowlist: this.parseDomainAllowlist(),
      maxConcurrentTasks: 10,
      maxRetries: 3,
      timeoutSec: 1800,
      ...config,
    };
  }

  private parseDomainAllowlist(): string[] {
    const allowlist = process.env.DOMAIN_ALLOWLIST || 'wikipedia.org,arxiv.org,github.com,stackoverflow.com';
    return allowlist.split(',').map(domain => domain.trim());
  }

  validateDepth(depth: number): { allowed: boolean; reason?: string } {
    if (depth > this.config.maxDepth) {
      return {
        allowed: false,
        reason: `Depth ${depth} exceeds maximum allowed depth of ${this.config.maxDepth}`,
      };
    }
    return { allowed: true };
  }

  validateChildrenCount(count: number): { allowed: boolean; reason?: string } {
    if (count > this.config.maxChildren) {
      return {
        allowed: false,
        reason: `Children count ${count} exceeds maximum allowed children of ${this.config.maxChildren}`,
      };
    }
    return { allowed: true };
  }

  validateBudget(currentCost: number, additionalCost: number): { allowed: boolean; reason?: string } {
    const totalCost = currentCost + additionalCost;
    if (totalCost > this.config.globalBudgetUSD) {
      return {
        allowed: false,
        reason: `Total cost $${totalCost.toFixed(2)} would exceed budget limit of $${this.config.globalBudgetUSD.toFixed(2)}`,
      };
    }
    return { allowed: true };
  }

  validateDomain(url: string): { allowed: boolean; reason?: string } {
    try {
      const domain = new URL(url).hostname.toLowerCase();
      const isAllowed = this.config.domainAllowlist.some(allowed => domain.includes(allowed));
      
      if (!isAllowed) {
        return {
          allowed: false,
          reason: `Domain ${domain} is not in the allowed domain list`,
        };
      }
      return { allowed: true };
    } catch (error) {
      return {
        allowed: false,
        reason: `Invalid URL format: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  validateRetries(attemptCount: number): { allowed: boolean; reason?: string } {
    if (attemptCount > this.config.maxRetries) {
      return {
        allowed: false,
        reason: `Retry attempt ${attemptCount} exceeds maximum allowed retries of ${this.config.maxRetries}`,
      };
    }
    return { allowed: true };
  }

  validateTimeout(timeoutSec: number): { allowed: boolean; reason?: string } {
    if (timeoutSec > this.config.timeoutSec) {
      return {
        allowed: false,
        reason: `Timeout ${timeoutSec}s exceeds maximum allowed timeout of ${this.config.timeoutSec}s`,
      };
    }
    return { allowed: true };
  }

  validateConcurrency(currentTasks: number): { allowed: boolean; reason?: string } {
    if (currentTasks >= this.config.maxConcurrentTasks) {
      return {
        allowed: false,
        reason: `Current task count ${currentTasks} is at or exceeds maximum concurrent tasks of ${this.config.maxConcurrentTasks}`,
      };
    }
    return { allowed: true };
  }

  validateTask(task: any): { allowed: boolean; reasons: string[] } {
    const reasons: string[] = [];

    // Validate depth
    const depthValidation = this.validateDepth(task.depth || 0);
    if (!depthValidation.allowed) {
      reasons.push(depthValidation.reason!);
    }

    // Validate budget
    const budgetValidation = this.validateBudget(0, task.budgetUSD || 0);
    if (!budgetValidation.allowed) {
      reasons.push(budgetValidation.reason!);
    }

    // Validate timeout
    const timeoutValidation = this.validateTimeout(task.timeoutSec || 300);
    if (!timeoutValidation.allowed) {
      reasons.push(timeoutValidation.reason!);
    }

    // Validate retry policy
    const retryValidation = this.validateRetries(task.retryPolicy?.maxRetries || 0);
    if (!retryValidation.allowed) {
      reasons.push(retryValidation.reason!);
    }

    return {
      allowed: reasons.length === 0,
      reasons,
    };
  }

  getConfig(): PolicyConfig {
    return { ...this.config };
  }
}

export class SecurityPolicy {
  private static readonly FORBIDDEN_PATTERNS = [
    /password/i,
    /secret/i,
    /key/i,
    /token/i,
    /credential/i,
    /private/i,
  ];

  private static readonly FORBIDDEN_DOMAINS = [
    'localhost',
    '127.0.0.1',
    '0.0.0.0',
    '::1',
  ];

  static validateInput(input: string): { allowed: boolean; reason?: string } {
    // Check for forbidden patterns
    for (const pattern of this.FORBIDDEN_PATTERNS) {
      if (pattern.test(input)) {
        return {
          allowed: false,
          reason: `Input contains forbidden pattern: ${pattern.source}`,
        };
      }
    }

    // Check for potential injection attempts
    const injectionPatterns = [
      /<script/i,
      /javascript:/i,
      /data:text\/html/i,
      /vbscript:/i,
      /on\w+\s*=/i,
    ];

    for (const pattern of injectionPatterns) {
      if (pattern.test(input)) {
        return {
          allowed: false,
          reason: `Input contains potential injection pattern: ${pattern.source}`,
        };
      }
    }

    return { allowed: true };
  }

  static validateUrl(url: string): { allowed: boolean; reason?: string } {
    try {
      const urlObj = new URL(url);
      
      // Check for forbidden domains
      for (const domain of this.FORBIDDEN_DOMAINS) {
        if (urlObj.hostname.includes(domain)) {
          return {
            allowed: false,
            reason: `URL contains forbidden domain: ${domain}`,
          };
        }
      }

      // Check for non-HTTP/HTTPS protocols
      if (!['http:', 'https:'].includes(urlObj.protocol)) {
        return {
          allowed: false,
          reason: `URL uses forbidden protocol: ${urlObj.protocol}`,
        };
      }

      return { allowed: true };
    } catch (error) {
      return {
        allowed: false,
        reason: `Invalid URL format: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  static sanitizeInput(input: string): string {
    return input
      .replace(/[<>]/g, '') // Remove angle brackets
      .replace(/javascript:/gi, '') // Remove javascript protocol
      .replace(/data:text\/html/gi, '') // Remove data URLs
      .replace(/on\w+\s*=/gi, '') // Remove event handlers
      .trim();
  }
}

export class RateLimiter {
  private requests = new Map<string, { count: number; resetTime: number }>();
  private readonly windowMs: number;
  private readonly maxRequests: number;

  constructor(windowMs: number = 60000, maxRequests: number = 100) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
  }

  isAllowed(identifier: string): { allowed: boolean; remaining: number; resetTime: number } {
    const now = Date.now();
    const record = this.requests.get(identifier);

    if (!record || now > record.resetTime) {
      // Reset or create new record
      this.requests.set(identifier, {
        count: 1,
        resetTime: now + this.windowMs,
      });
      return {
        allowed: true,
        remaining: this.maxRequests - 1,
        resetTime: now + this.windowMs,
      };
    }

    if (record.count >= this.maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        resetTime: record.resetTime,
      };
    }

    // Increment count
    record.count++;
    this.requests.set(identifier, record);

    return {
      allowed: true,
      remaining: this.maxRequests - record.count,
      resetTime: record.resetTime,
    };
  }

  clear(): void {
    this.requests.clear();
  }
}
