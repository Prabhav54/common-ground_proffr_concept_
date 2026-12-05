import { z } from "zod";

const empty = (v: unknown) => (v === "" ? undefined : v);

const envSchema = z.object({
  DATABASE_URL: z.preprocess(empty, z.string().default("file:./local.db")),
  DATABASE_AUTH_TOKEN: z.preprocess(empty, z.string().optional()),
  OLLAMA_BASE_URL: z.preprocess(empty, z.url().optional()),
  OLLAMA_MODEL: z.preprocess(empty, z.string().default("qwen2.5:7b-instruct")),
  SMTP_HOST: z.preprocess(empty, z.string().optional()),
  SMTP_PORT: z.preprocess(empty, z.coerce.number().int().default(465)),
  SMTP_USER: z.preprocess(empty, z.string().optional()),
  SMTP_PASS: z.preprocess(empty, z.string().optional()),
  SMTP_FROM: z.preprocess(empty, z.string().optional()),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

export function env(): Env {
  cached ??= envSchema.parse(process.env);
  return cached;
}

export function hasSmtp(e: Env = env()): boolean {
  return Boolean(e.SMTP_HOST && e.SMTP_USER && e.SMTP_PASS);
}
