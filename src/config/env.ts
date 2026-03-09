import "dotenv/config";
import { z } from "zod/v4";

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  OPENROUTER_API_KEY: z.string().min(1, "OPENROUTER_API_KEY is required"),
  OPENROUTER_MODEL: z.string().default("anthropic/claude-sonnet-4"),
  GITHUB_APP_ID: z.string().min(1, "GITHUB_APP_ID is required"),
  GITHUB_APP_PRIVATE_KEY: z.string().min(1, "GITHUB_APP_PRIVATE_KEY is required"),
  GITHUB_APP_INSTALLATION_ID: z.coerce.number({ message: "GITHUB_APP_INSTALLATION_ID must be a number" }),
  GITHUB_DEFAULT_REPO_OWNER: z.string().min(1, "GITHUB_DEFAULT_REPO_OWNER is required"),
  GITHUB_DEFAULT_REPO_NAME: z.string().min(1, "GITHUB_DEFAULT_REPO_NAME is required"),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    console.error("Invalid environment variables:");
    console.error(z.prettifyError(result.error));
    process.exit(1);
  }
  return result.data;
}

export const env = loadEnv();
