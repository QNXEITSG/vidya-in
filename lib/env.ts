/**
 * Environment variable validation (Stage 2 · J4).
 * Every runtime variable in VIDYA is optional in local development (offline
 * fallbacks stay active), but any variable that *is* provided must be syntactically valid
 * so misconfigured preview or production deployments fail fast with a clear message.
 */

const URL_ENV_VARS = [
  "SITE_URL",
  "NEXT_PUBLIC_SITE_URL",
  "GINI_SERVER_URL",
  "GINI_OLLAMA_URL",
  "GINI_LLAMACPP_URL",
  "CONTACT_WEBHOOK_URL",
  "NEXT_PUBLIC_ANALYTICS_ENDPOINT",
  "NEXT_PUBLIC_ERROR_ENDPOINT",
] as const;

const VALID_GINI_RUNTIMES = new Set(["ollama", "llamacpp", "local", "server"]);

export type EnvValidationResult = {
  ok: boolean;
  errors: string[];
};

export function validateEnvironment(
  env: Record<string, string | undefined> = process.env,
): EnvValidationResult {
  const errors: string[] = [];

  for (const key of URL_ENV_VARS) {
    const raw = env[key]?.trim();
    if (!raw) continue;
    try {
      const parsed = new URL(raw);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        errors.push(`${key} must use http:// or https:// (received "${raw}").`);
      }
    } catch {
      errors.push(`${key} is not a valid URL (received "${raw}").`);
    }
  }

  const runtime = env.GINI_RUNTIME?.trim().toLowerCase();
  if (runtime && !VALID_GINI_RUNTIMES.has(runtime)) {
    errors.push(
      `GINI_RUNTIME must be one of ollama, llamacpp, local, server (received "${runtime}").`,
    );
  }

  const numGpu = env.GINI_NUM_GPU?.trim();
  if (numGpu && (!/^\d+$/.test(numGpu) || Number(numGpu) < 0)) {
    errors.push(`GINI_NUM_GPU must be a non-negative integer (received "${numGpu}").`);
  }

  return { ok: errors.length === 0, errors };
}

export function assertValidEnvironment(
  env: Record<string, string | undefined> = process.env,
): void {
  const result = validateEnvironment(env);
  if (!result.ok) {
    throw new Error(
      `Invalid VIDYA environment configuration:\n- ${result.errors.join("\n- ")}`,
    );
  }
}
