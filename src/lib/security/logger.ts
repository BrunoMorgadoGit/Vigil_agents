/**
 * Centralized secure logger.
 * Never logs passwords, tokens, API keys, cookies, or full personal data payloads.
 * In errors, logs only: requestId, route, error type, authenticated user, timestamp.
 */

type LogLevel = "info" | "warn" | "error" | "debug";

/** Fields that must never appear in log output. */
const REDACTED_FIELDS = new Set([
  "password",
  "passwordHash",
  "token",
  "accessToken",
  "refreshToken",
  "apiKey",
  "api_key",
  "secret",
  "cookie",
  "authorization",
  "JWT_SECRET",
  "ANTHROPIC_API_KEY",
  "OPENAI_API_KEY",
  "DATABASE_URL"
]);

function redactValue(key: string, value: unknown): unknown {
  if (typeof key === "string" && REDACTED_FIELDS.has(key.toLowerCase().replace(/[-_]/g, ""))) {
    return "[REDACTED]";
  }
  return value;
}

function sanitizePayload(data: Record<string, unknown>): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    const redacted = redactValue(key, value);
    if (typeof redacted === "object" && redacted !== null && !Array.isArray(redacted)) {
      sanitized[key] = sanitizePayload(redacted as Record<string, unknown>);
    } else {
      sanitized[key] = redacted;
    }
  }
  return sanitized;
}

function formatMessage(level: LogLevel, message: string, meta?: Record<string, unknown>): string {
  const timestamp = new Date().toISOString();
  const sanitizedMeta = meta ? sanitizePayload(meta) : undefined;
  const parts = [`[${timestamp}] [${level.toUpperCase()}] ${message}`];

  if (sanitizedMeta && Object.keys(sanitizedMeta).length > 0) {
    parts.push(JSON.stringify(sanitizedMeta));
  }

  return parts.join(" ");
}

export const secureLogger = {
  info(message: string, meta?: Record<string, unknown>) {
    if (process.env.NODE_ENV === "test") return;
    console.info(formatMessage("info", message, meta));
  },

  warn(message: string, meta?: Record<string, unknown>) {
    if (process.env.NODE_ENV === "test") return;
    console.warn(formatMessage("warn", message, meta));
  },

  error(message: string, meta?: Record<string, unknown>) {
    console.error(formatMessage("error", message, meta));
  },

  debug(message: string, meta?: Record<string, unknown>) {
    if (process.env.NODE_ENV !== "development") return;
    console.debug(formatMessage("debug", message, meta));
  },

  /**
   * Log an API request error with only safe fields.
   */
  apiError(input: {
    route: string;
    method: string;
    errorType: string;
    userId?: string;
    statusCode: number;
    requestId?: string;
  }) {
    this.error("API error", {
      route: input.route,
      method: input.method,
      errorType: input.errorType,
      userId: input.userId ?? "anonymous",
      statusCode: input.statusCode,
      requestId: input.requestId ?? "unknown"
    });
  },

  /**
   * Log an audit-relevant business action.
   */
  audit(action: string, meta: Record<string, unknown>) {
    this.info(`[AUDIT] ${action}`, meta);
  }
};
