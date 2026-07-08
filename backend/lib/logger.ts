/**
 * Minimal structured logger (console-based).
 * growth-hub is an internal tool — no need for pino/otel like the main app.
 * Signature mirrors pino loosely: logger.info(obj?, msg).
 */

type Meta = Record<string, unknown>;

function emit(level: "info" | "warn" | "error", a?: Meta | string, b?: string) {
  const [meta, msg] = typeof a === "string" ? [undefined, a] : [a, b];
  const line = `[${level}] ${msg ?? ""}`.trim();
  const fn = level === "error" ? console.error : level === "warn" ? console.warn : console.log;
  if (meta) fn(line, meta);
  else fn(line);
}

export const logger = {
  info: (a?: Meta | string, b?: string) => emit("info", a, b),
  warn: (a?: Meta | string, b?: string) => emit("warn", a, b),
  error: (a?: Meta | string, b?: string) => emit("error", a, b),
};
