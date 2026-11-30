import { Platform } from 'react-native';

/** Error codes the app reacts to. Every other code is shown as is. */
export const ErrorCode = {
  Unauthorized: 'UNAUTHORIZED',
  OddsChanged: 'ODDS_CHANGED',
  /** Client-side: the API could not be reached at all. */
  NetworkError: 'NETWORK_ERROR',
} as const;

const DEFAULT_API_URL = Platform.select({
  // The Android emulator reaches the host machine through 10.0.2.2.
  android: 'http://10.0.2.2:3000',
  default: 'http://localhost:3000',
});

/** EXPO_PUBLIC_* variables are inlined into the JS bundle when it is built. */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_URL).replace(/\/+$/, '');

const REQUEST_TIMEOUT_MS = 10_000;

export class ApiError extends Error {
  public constructor(
    public readonly code: string,
    message: string,
    public readonly status: number | null,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  token?: string | null;
}

type Envelope<T> = { data: T } | { error: { code: string; message: string } };

/**
 * Sends a request to the BetLab API and unwraps the { data } / { error } envelope.
 * Auth is the Bearer token only: cookies are neither sent nor stored (credentials: 'omit'),
 * so the session cookie the API sets on login has no effect on the app.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? (options.body === undefined ? 'GET' : 'POST'),
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      credentials: 'omit',
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(
      ErrorCode.NetworkError,
      `Cannot reach the BetLab API at ${API_URL}. Check that the backend is running.`,
      null,
    );
  } finally {
    clearTimeout(timeout);
  }

  const payload = (await response.json().catch(() => null)) as Envelope<T> | null;
  if (payload && 'error' in payload) {
    throw new ApiError(payload.error.code, payload.error.message, response.status);
  }
  if (!response.ok || payload === null || !('data' in payload)) {
    throw new ApiError(
      'UNEXPECTED_RESPONSE',
      `Unexpected response from ${API_URL}: HTTP ${response.status}`,
      response.status,
    );
  }
  return payload.data;
}

export interface ErrorInfo {
  message: string;
  code: string;
}

export function toErrorInfo(error: unknown): ErrorInfo {
  if (error instanceof ApiError) {
    return { message: error.message, code: error.code };
  }
  return { message: 'Something went wrong', code: 'UNKNOWN' };
}
