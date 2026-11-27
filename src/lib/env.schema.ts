import { z } from "zod";

export const envSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(10),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(10),
  GEMINI_API_KEY: z.string().optional(),
  GROQ_API_KEY: z.string().optional(),
  OPENROUTER_API_KEY: z.string().optional(),
  OLLAMA_BASE_URL: z.string().url().optional(),
  OLLAMA_MODEL: z.string().optional(),
  OLLAMA_ALT_MODEL: z.string().optional(),
  AI_LOCAL_MODE: z.string().optional(),
  STT_MODEL: z.string().optional(),
  CLOUDFLARE_ACCOUNT_ID: z.string().optional(),
  CLOUDFLARE_API_TOKEN: z.string().optional(),
  FASTER_WHISPER_URL: z.string().url().optional(),
  NEXT_PUBLIC_KOKORO_URL: z.string().url().optional(),
  RATE_LIMIT_USER_PER_MIN: z.coerce.number().positive().optional(),
  RATE_LIMIT_PROJECT_PER_MIN: z.coerce.number().positive().optional(),
  DATABASE_URL: z.string().url(),
  DIRECT_URL: z.string().url(),
  BETA_TEST_EMAIL_A: z.string().email().optional(),
  BETA_TEST_EMAIL_B: z.string().email().optional(),
  BETA_TEST_PASSWORD_A: z.string().optional(),
  BETA_TEST_PASSWORD_B: z.string().optional(),
  GEMINI_MODEL: z.string().optional(),
  GROQ_MODEL: z.string().optional(),
  OPENROUTER_MODEL: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(): Env {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment variables:\n${issues}`);
  }
  return result.data;
}

export const env = validateEnv();