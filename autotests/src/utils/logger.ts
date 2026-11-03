import { env } from '@configs/env';

const LEVELS = ['debug', 'info', 'warn', 'error'] as const;
type Level = (typeof LEVELS)[number];

function log(level: Level, message: string, meta?: unknown): void {
  if (LEVELS.indexOf(level) < LEVELS.indexOf(env.LOG_LEVEL)) {
    return;
  }
  const line = `[${new Date().toISOString()}] ${level.toUpperCase()} ${message}`;
  const output = level === 'error' || level === 'warn' ? console.error : console.log;
  if (meta === undefined) {
    output(line);
  } else {
    output(line, meta);
  }
}

export const logger = {
  debug: (message: string, meta?: unknown): void => log('debug', message, meta),
  info: (message: string, meta?: unknown): void => log('info', message, meta),
  warn: (message: string, meta?: unknown): void => log('warn', message, meta),
  error: (message: string, meta?: unknown): void => log('error', message, meta),
};
