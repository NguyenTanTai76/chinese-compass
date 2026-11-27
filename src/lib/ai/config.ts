import { z } from "zod";

export const AiProviderConfigSchema = z.object({
  name: z.string(),
  enabled: z.boolean().default(true),
  priority: z.number().default(0),
  baseUrl: z.string().optional(),
  apiKey: z.string().optional(),
  model: z.string(),
  timeoutMs: z.number().default(10000),
  maxTokens: z.number().optional(),
  temperature: z.number().default(0.5),
  quota: z.object({
    requestsPerDay: z.number().optional(),
    tokensPerDay: z.number().optional(),
    audioSecondsPerDay: z.number().optional(),
  }).optional(),
  circuitBreaker: z.object({
    failureThreshold: z.number().default(5),
    resetTimeoutMs: z.number().default(60000),
    halfOpenRequests: z.number().default(3),
  }).optional(),
});

export type AiProviderConfig = z.infer<typeof AiProviderConfigSchema>;

export const AiRouterConfigSchema = z.object({
  providers: z.array(AiProviderConfigSchema),
  cache: z.object({
    enabled: z.boolean().default(true),
    ttlMs: z.number().default(3600000),
    maxEntries: z.number().default(1000),
  }),
  fallback: z.object({
    enabled: z.boolean().default(true),
    order: z.array(z.string()).default(["web-speech", "whisper-wasm", "mock"]),
  }),
  byok: z.object({
    enabled: z.boolean().default(false),
    encryptedKeyField: z.string().default("encrypted_ai_key"),
  }),
  defaultProvider: z.string().optional(),
});

export type AiRouterConfig = z.infer<typeof AiRouterConfigSchema>;

export const DEFAULT_AI_ROUTER_CONFIG: AiRouterConfig = {
  providers: [
    {
      name: "gemini",
      enabled: true,
      priority: 10,
      model: "gemini-3.1-flash-lite",
      timeoutMs: 10000,
      temperature: 0.5,
      quota: {
        requestsPerDay: 1500,
        tokensPerDay: 1000000,
      },
      circuitBreaker: {
        failureThreshold: 5,
        resetTimeoutMs: 60000,
        halfOpenRequests: 3,
      },
    },
    {
      name: "groq",
      enabled: true,
      priority: 20,
      model: "llama-3.3-70b-versatile",
      timeoutMs: 8000,
      temperature: 0.5,
      quota: {
        requestsPerDay: 1000,
        tokensPerDay: 500000,
      },
      circuitBreaker: {
        failureThreshold: 5,
        resetTimeoutMs: 60000,
        halfOpenRequests: 3,
      },
    },
    {
      name: "openrouter",
      enabled: true,
      priority: 30,
      model: "qwen/qwen-2.5-72b-instruct:free",
      timeoutMs: 12000,
      temperature: 0.5,
      quota: {
        requestsPerDay: 200,
        tokensPerDay: 200000,
      },
      circuitBreaker: {
        failureThreshold: 3,
        resetTimeoutMs: 120000,
        halfOpenRequests: 2,
      },
    },
    {
      name: "ollama",
      enabled: false,
      priority: 40,
      model: "qwen2.5:7b",
      baseUrl: "http://localhost:11434",
      timeoutMs: 30000,
      temperature: 0.5,
      quota: {
        requestsPerDay: 10000,
        tokensPerDay: 5000000,
      },
      circuitBreaker: {
        failureThreshold: 10,
        resetTimeoutMs: 30000,
        halfOpenRequests: 5,
      },
    },
  ],
  cache: {
    enabled: true,
    ttlMs: 3600000,
    maxEntries: 1000,
  },
  fallback: {
    enabled: true,
    order: ["web-speech", "whisper-wasm", "mock"],
  },
  byok: {
    enabled: false,
    encryptedKeyField: "encrypted_ai_key",
  },
};

export function loadAiRouterConfig(): AiRouterConfig {
  const configStr = process.env.AI_ROUTER_CONFIG;
  if (configStr) {
    try {
      const parsed = JSON.parse(configStr);
      return AiRouterConfigSchema.parse(parsed);
    } catch {
      console.warn("[AI Router] Invalid config, using defaults");
    }
  }
  return DEFAULT_AI_ROUTER_CONFIG;
}