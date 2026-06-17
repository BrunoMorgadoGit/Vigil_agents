/**
 * In-memory sliding-window rate limiter.
 * Tracks request counts per key (IP or userId) within a time window.
 *
 * For production, replace with Redis-based solution.
 */

type RateLimitEntry = {
  count: number;
  resetAt: number;
};

const store = new Map<string, RateLimitEntry>();

/** Clean expired entries periodically to prevent memory leaks. */
const CLEANUP_INTERVAL_MS = 60_000;
let lastCleanup = Date.now();

function cleanup() {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL_MS) return;
  lastCleanup = now;

  for (const [key, entry] of store) {
    if (entry.resetAt <= now) {
      store.delete(key);
    }
  }
}

export type RateLimitConfig = {
  /** Unique prefix to namespace different limiters. */
  prefix: string;
  /** Maximum requests allowed within the window. */
  maxRequests: number;
  /** Window duration in seconds. */
  windowSeconds: number;
};

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  resetAt: number;
};

/**
 * Check and consume a rate limit attempt.
 * Returns whether the request is allowed and how many attempts remain.
 */
export function checkRateLimit(key: string, config: RateLimitConfig): RateLimitResult {
  cleanup();

  const fullKey = `${config.prefix}:${key}`;
  const now = Date.now();
  const entry = store.get(fullKey);

  if (!entry || entry.resetAt <= now) {
    const resetAt = now + config.windowSeconds * 1000;
    store.set(fullKey, { count: 1, resetAt });
    return { allowed: true, remaining: config.maxRequests - 1, resetAt };
  }

  if (entry.count >= config.maxRequests) {
    return { allowed: false, remaining: 0, resetAt: entry.resetAt };
  }

  entry.count++;
  return { allowed: true, remaining: config.maxRequests - entry.count, resetAt: entry.resetAt };
}

/** Predefined rate limit configurations. */
export const RATE_LIMITS = {
  /** Login: 5 attempts per minute per IP. */
  LOGIN: { prefix: "login", maxRequests: 5, windowSeconds: 60 } satisfies RateLimitConfig,

  /** Lead form: 10 submissions per minute per IP. */
  LEAD_FORM: { prefix: "lead_form", maxRequests: 10, windowSeconds: 60 } satisfies RateLimitConfig,

  /** Agent generation: 20 calls per hour per user. */
  AGENT_GENERATION: {
    prefix: "agent_gen",
    maxRequests: 20,
    windowSeconds: 3600
  } satisfies RateLimitConfig,

  /** Enrichment: 20 calls per hour per user. */
  ENRICHMENT: { prefix: "enrich", maxRequests: 20, windowSeconds: 3600 } satisfies RateLimitConfig
} as const;
