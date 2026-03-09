const PREFIX = "[issue-bridge]";

function timestamp(): string {
  return new Date().toISOString();
}

export const logger = {
  info(message: string, data?: Record<string, unknown>): void {
    console.log(`${timestamp()} ${PREFIX} INFO  ${message}`, data ?? "");
  },
  warn(message: string, data?: Record<string, unknown>): void {
    console.warn(`${timestamp()} ${PREFIX} WARN  ${message}`, data ?? "");
  },
  error(message: string, data?: Record<string, unknown>): void {
    console.error(`${timestamp()} ${PREFIX} ERROR ${message}`, data ?? "");
  },
};
