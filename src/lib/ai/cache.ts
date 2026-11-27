import { createHash } from "crypto";

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  hits: number;
}

export interface AiCacheConfig {
  enabled: boolean;
  ttlMs: number;
  maxEntries: number;
}

export class AiCache<T = Record<string, unknown>> {
  private cache = new Map<string, CacheEntry<T>>();
  private readonly config: AiCacheConfig;

  constructor(config: AiCacheConfig) {
    this.config = config;
  }

  private hashKey(key: string): string {
    return createHash("sha256").update(key).digest("hex").slice(0, 32);
  }

  private makeKey(provider: string, prompt: string, schema?: unknown): string {
    const schemaHash = schema ? createHash("sha256").update(JSON.stringify(schema)).digest("hex").slice(0, 16) : "none";
    return `${provider}:${schemaHash}:${this.hashKey(prompt)}`;
  }

  get(provider: string, prompt: string, schema?: unknown): T | null {
    if (!this.config.enabled) return null;
    const key = this.makeKey(provider, prompt, schema);
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.timestamp > this.config.ttlMs) {
      this.cache.delete(key);
      return null;
    }
    entry.hits++;
    return entry.data;
  }

  set(provider: string, prompt: string, data: T, schema?: unknown): void {
    if (!this.config.enabled) return;
    if (this.cache.size >= this.config.maxEntries) {
      this.evictOldest();
    }
    const key = this.makeKey(provider, prompt, schema);
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      hits: 0,
    });
  }

  private evictOldest(): void {
    let oldestKey: string | null = null;
    let oldestTime = Infinity;
    for (const [key, entry] of this.cache.entries()) {
      if (entry.timestamp < oldestTime) {
        oldestTime = entry.timestamp;
        oldestKey = key;
      }
    }
    if (oldestKey) this.cache.delete(oldestKey);
  }

  clear(): void {
    this.cache.clear();
  }

  getStats(): { size: number; maxEntries: number; hitRate: number } {
    let totalHits = 0;
    let totalRequests = 0;
    for (const entry of this.cache.values()) {
      totalHits += entry.hits;
      totalRequests += entry.hits + 1;
    }
    return {
      size: this.cache.size,
      maxEntries: this.config.maxEntries,
      hitRate: totalRequests > 0 ? totalHits / totalRequests : 0,
    };
  }
}

export const aiCache = new AiCache<Record<string, unknown>>({
  enabled: true,
  ttlMs: 3600000,
  maxEntries: 1000,
});