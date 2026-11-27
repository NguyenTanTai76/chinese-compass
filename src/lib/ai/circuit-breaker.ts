export type CircuitState = "closed" | "open" | "half-open";

export interface CircuitBreakerConfig {
  failureThreshold: number;
  resetTimeoutMs: number;
  halfOpenRequests: number;
}

export interface CircuitBreakerState {
  state: CircuitState;
  failures: number;
  successes: number;
  lastFailure: number;
  nextAttempt: number;
}

export class CircuitBreaker {
  private state: CircuitBreakerState = {
    state: "closed",
    failures: 0,
    successes: 0,
    lastFailure: 0,
    nextAttempt: 0,
  };

  constructor(private readonly config: CircuitBreakerConfig) {}

  canExecute(): boolean {
    if (this.state.state === "closed") return true;
    if (this.state.state === "open") {
      if (Date.now() >= this.state.nextAttempt) {
        this.state.state = "half-open";
        this.state.successes = 0;
        return true;
      }
      return false;
    }
    return this.state.successes < this.config.halfOpenRequests;
  }

  recordSuccess(): void {
    if (this.state.state === "half-open") {
      this.state.successes++;
      if (this.state.successes >= this.config.halfOpenRequests) {
        this.state.state = "closed";
        this.state.failures = 0;
      }
    } else if (this.state.state === "closed") {
      this.state.failures = 0;
    }
  }

  recordFailure(): void {
    this.state.lastFailure = Date.now();
    this.state.failures++;

    if (this.state.state === "half-open") {
      this.state.state = "open";
      this.state.nextAttempt = Date.now() + this.config.resetTimeoutMs;
    } else if (this.state.failures >= this.config.failureThreshold) {
      this.state.state = "open";
      this.state.nextAttempt = Date.now() + this.config.resetTimeoutMs;
    }
  }

  getState(): CircuitBreakerState {
    return { ...this.state };
  }

  reset(): void {
    this.state = {
      state: "closed",
      failures: 0,
      successes: 0,
      lastFailure: 0,
      nextAttempt: 0,
    };
  }
}

export interface QuotaUsage {
  requests: number;
  tokens: number;
  audioSeconds: number;
  date: string;
}

export class QuotaTracker {
  private usage: Map<string, QuotaUsage> = new Map();
  private readonly limits: Map<string, { requestsPerDay?: number; tokensPerDay?: number; audioSecondsPerDay?: number }> = new Map();

  setLimit(provider: string, limits: { requestsPerDay?: number; tokensPerDay?: number; audioSecondsPerDay?: number }): void {
    this.limits.set(provider, limits);
  }

  private getTodayKey(): string {
    return new Date().toISOString().split("T")[0];
  }

  private getUsageKey(provider: string): string {
    return `${provider}:${this.getTodayKey()}`;
  }

  getUsage(provider: string): QuotaUsage {
    const key = this.getUsageKey(provider);
    const existing = this.usage.get(key);
    if (existing) return existing;
    return { requests: 0, tokens: 0, audioSeconds: 0, date: this.getTodayKey() };
  }

  increment(provider: string, delta: { requests?: number; tokens?: number; audioSeconds?: number }): void {
    const key = this.getUsageKey(provider);
    const usage = this.getUsage(provider);
    usage.requests += delta.requests ?? 0;
    usage.tokens += delta.tokens ?? 0;
    usage.audioSeconds += delta.audioSeconds ?? 0;
    this.usage.set(key, usage);
  }

  getRemaining(provider: string): { requests?: number; tokens?: number; audioSeconds?: number } {
    const limits = this.limits.get(provider);
    if (!limits) return {};
    const usage = this.getUsage(provider);
    return {
      requests: limits.requestsPerDay ? Math.max(0, limits.requestsPerDay - usage.requests) : undefined,
      tokens: limits.tokensPerDay ? Math.max(0, limits.tokensPerDay - usage.tokens) : undefined,
      audioSeconds: limits.audioSecondsPerDay ? Math.max(0, limits.audioSecondsPerDay - usage.audioSeconds) : undefined,
    };
  }

  isExceeded(provider: string, type: "requests" | "tokens" | "audioSeconds" = "requests"): boolean {
    const limits = this.limits.get(provider);
    if (!limits) return false;
    const usage = this.getUsage(provider);
    const limit = limits[`${type}PerDay` as keyof typeof limits];
    if (!limit) return false;
    return usage[type] >= limit * 0.8;
  }

  getUsagePercent(provider: string): { requests?: number; tokens?: number; audioSeconds?: number } {
    const limits = this.limits.get(provider);
    if (!limits) return {};
    const usage = this.getUsage(provider);
    return {
      requests: limits.requestsPerDay ? Math.round((usage.requests / limits.requestsPerDay) * 100) : undefined,
      tokens: limits.tokensPerDay ? Math.round((usage.tokens / limits.tokensPerDay) * 100) : undefined,
      audioSeconds: limits.audioSecondsPerDay ? Math.round((usage.audioSeconds / limits.audioSecondsPerDay) * 100) : undefined,
    };
  }

  reset(provider?: string): void {
    if (provider) {
      const key = this.getUsageKey(provider);
      this.usage.delete(key);
    } else {
      this.usage.clear();
    }
  }
}

export const quotaTracker = new QuotaTracker();