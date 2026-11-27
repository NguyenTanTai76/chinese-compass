import { loadAiRouterConfig, type AiRouterConfig, type AiProviderConfig } from "./config";
import { CircuitBreaker, type CircuitBreakerState } from "./circuit-breaker";
import { quotaTracker, type QuotaUsage } from "./circuit-breaker";
import { aiCache, type AiCache } from "./cache";
import { callAiJson, type AiProvider, AiUnavailableError } from "./index";
import { parseJsonObject } from "./index";

export interface AiRouterOptions {
  systemPrompt: string;
  userPrompt: string;
  responseSchema?: unknown;
  budgetMs?: number;
  accept?: (data: Record<string, unknown>) => boolean;
  preferredProvider?: string;
  requireJson?: boolean;
}

export type AiProviderWithCache = AiProvider | "cache";

export interface AiRouterResult {
  data: Record<string, unknown>;
  provider: AiProviderWithCache;
  cached: boolean;
  latencyMs: number;
  tokensUsed?: number;
}

export interface ProviderHealth {
  name: string;
  enabled: boolean;
  state: CircuitBreakerState;
  quotaUsage: QuotaUsage;
  quotaPercent: { requests?: number; tokens?: number; audioSeconds?: number };
  remaining: { requests?: number; tokens?: number; audioSeconds?: number };
  isHealthy: boolean;
}

export class AiRouter {
  private config: AiRouterConfig;
  private circuitBreakers: Map<string, CircuitBreaker> = new Map();
  private cache: AiCache;

  constructor(config?: Partial<AiRouterConfig>) {
    const loadedConfig = config ? { ...loadAiRouterConfig(), ...config } : loadAiRouterConfig();
    this.config = loadedConfig;
    this.cache = aiCache;

    for (const provider of this.config.providers) {
      if (provider.circuitBreaker) {
        this.circuitBreakers.set(provider.name, new CircuitBreaker(provider.circuitBreaker));
      }
      if (provider.quota) {
        quotaTracker.setLimit(provider.name, provider.quota);
      }
    }
  }

  getConfig(): AiRouterConfig {
    return this.config;
  }

  async call(options: AiRouterOptions): Promise<AiRouterResult> {
    const startTime = Date.now();
    const { systemPrompt, userPrompt, responseSchema, budgetMs = 10000, accept, preferredProvider } = options;

    const cacheKey = `${systemPrompt}|${userPrompt}|${JSON.stringify(responseSchema || {})}`;
    const cached = this.cache.get("router", cacheKey, responseSchema);
    if (cached) {
      return { data: cached, provider: "cache", cached: true, latencyMs: Date.now() - startTime };
    }

    let lastError: Error | null = null;
    const providers = this.getOrderedProviders(preferredProvider);

    for (const provider of providers) {
      if (!this.canUseProvider(provider)) continue;

      try {
        const result = await this.callProvider(provider.name, {
          systemPrompt,
          userPrompt,
          responseSchema,
          budgetMs,
          accept,
        });

        this.recordSuccess(provider.name, result.data);
        this.cache.set("router", cacheKey, result.data, responseSchema);
        return { ...result, cached: false, latencyMs: Date.now() - startTime };
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        this.recordFailure(provider.name);
      }
    }

    if (this.config.fallback.enabled) {
      const fallbackResult = await this.tryFallback(options);
      if (fallbackResult) return fallbackResult;
    }

    throw lastError || new AiUnavailableError("Tất cả AI provider đều không khả dụng");
  }

  private getOrderedProviders(preferredProvider?: string): AiProviderConfig[] {
    const enabled = this.config.providers.filter(p => p.enabled);
    if (preferredProvider) {
      const preferred = enabled.find(p => p.name === preferredProvider);
      if (preferred) {
        return [preferred, ...enabled.filter(p => p.name !== preferredProvider)];
      }
    }
    return enabled.sort((a, b) => (a.priority || 0) - (b.priority || 0));
  }

  private canUseProvider(provider: AiProviderConfig): boolean {
    const breaker = this.circuitBreakers.get(provider.name);
    if (breaker && !breaker.canExecute()) return false;
    if (quotaTracker.isExceeded(provider.name)) return false;
    return true;
  }

  private async callProvider(
    providerName: string,
    options: { systemPrompt: string; userPrompt: string; responseSchema?: unknown; budgetMs: number; accept?: (data: Record<string, unknown>) => boolean }
  ): Promise<{ data: Record<string, unknown>; provider: AiProvider; tokensUsed?: number }> {
    const provider = this.config.providers.find(p => p.name === providerName);
    if (!provider) throw new Error(`Provider ${providerName} not found`);

    const envKey = `${providerName.toUpperCase()}_API_KEY`;
    if (!process.env[envKey] && providerName !== "ollama") {
      throw new Error(`Missing ${envKey}`);
    }

    const result = await callAiJson({
      systemPrompt: options.systemPrompt,
      userPrompt: options.userPrompt,
      responseSchema: options.responseSchema ?? { type: "object" },
      budgetMs: options.budgetMs,
      accept: options.accept,
    });

    const tokensUsed = this.estimateTokens(options.userPrompt, JSON.stringify(result.data));
    quotaTracker.increment(providerName, { requests: 1, tokens: tokensUsed });

    return { data: result.data, provider: result.provider, tokensUsed };
  }

  private estimateTokens(prompt: string, response: string): number {
    return Math.ceil((prompt.length + response.length) / 4);
  }

  private recordSuccess(providerName: string, _data: Record<string, unknown>): void {
    const breaker = this.circuitBreakers.get(providerName);
    if (breaker) breaker.recordSuccess();
  }

  private recordFailure(providerName: string): void {
    const breaker = this.circuitBreakers.get(providerName);
    if (breaker) breaker.recordFailure();
  }

  private async tryFallback(options: AiRouterOptions): Promise<AiRouterResult | null> {
    const startTime = Date.now();
    const { systemPrompt, userPrompt, responseSchema, accept } = options;

    for (const fallback of this.config.fallback.order) {
      try {
        let data: Record<string, unknown>;

        switch (fallback) {
          case "web-speech":
            data = await this.webSpeechFallback(systemPrompt, userPrompt);
            break;
          case "whisper-wasm":
            data = await this.whisperWasmFallback(userPrompt);
            break;
          case "mock":
            data = this.mockFallback(systemPrompt, userPrompt, responseSchema);
            break;
          default:
            continue;
        }

        if (accept && !accept(data)) continue;
        return { data, provider: fallback as AiProviderWithCache, cached: false, latencyMs: Date.now() - startTime };
      } catch {
        continue;
      }
    }
    return null;
  }

  private async webSpeechFallback(systemPrompt: string, userPrompt: string): Promise<Record<string, unknown>> {
    if (typeof window === "undefined") throw new Error("Web Speech not available on server");
    return { reply_zh: "", reply_vi: "Chế độ ngoại tuyến: vui lòng nhập câu trả lời", source: "mock" };
  }

  private async whisperWasmFallback(_audioPrompt: string): Promise<Record<string, unknown>> {
    return { transcript: "", confidence: 0, source: "whisper-wasm" };
  }

  private mockFallback(systemPrompt: string, userPrompt: string, schema?: unknown): Record<string, unknown> {
    if (schema && typeof schema === "object" && "required" in schema && Array.isArray((schema as { required: string[] }).required)) {
      const required = (schema as { required: string[] }).required;
      const mock: Record<string, unknown> = {};
      for (const field of required) {
        if (field === "reply_zh") mock[field] = "";
        else if (field === "reply_vi") mock[field] = "[Chế độ ngoại tuyến]";
        else if (field === "score") mock[field] = 0;
        else if (field === "feedback") mock[field] = "AI không khả dụng, đang dùng chế độ ngoại tuyến";
        else mock[field] = "";
      }
      return mock;
    }
    return { reply_zh: "", reply_vi: "[Chế độ ngoại tuyến]", source: "mock" };
  }

  getHealth(): ProviderHealth[] {
    return this.config.providers.map(provider => {
      const breaker = this.circuitBreakers.get(provider.name);
      const quotaUsage = quotaTracker.getUsage(provider.name);
      const quotaPercent = quotaTracker.getUsagePercent(provider.name);
      const remaining = quotaTracker.getRemaining(provider.name);
      const isHealthy = provider.enabled && (!breaker || breaker.getState().state !== "open") && !quotaTracker.isExceeded(provider.name);

      return {
        name: provider.name,
        enabled: provider.enabled,
        state: breaker?.getState() || { state: "closed" as const, failures: 0, successes: 0, lastFailure: 0, nextAttempt: 0 },
        quotaUsage,
        quotaPercent,
        remaining,
        isHealthy,
      };
    });
  }

  getCacheStats() {
    return this.cache.getStats();
  }

  resetProvider(providerName: string): void {
    const breaker = this.circuitBreakers.get(providerName);
    if (breaker) breaker.reset();
    quotaTracker.reset(providerName);
  }

  async testProvider(providerName: string): Promise<{ success: boolean; latencyMs: number; error?: string }> {
    const startTime = Date.now();
    try {
      await this.call({
        systemPrompt: "Test",
        userPrompt: "Ping",
        responseSchema: { type: "object", properties: { pong: { type: "string" } }, required: ["pong"] },
        budgetMs: 5000,
        preferredProvider: providerName,
      });
      return { success: true, latencyMs: Date.now() - startTime };
    } catch (error) {
      return { success: false, latencyMs: Date.now() - startTime, error: error instanceof Error ? error.message : String(error) };
    }
  }
}

export const aiRouter = new AiRouter();