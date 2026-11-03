export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Browser-side fetch: the session cookie authenticates, the envelope is unwrapped. */
export async function apiFetch<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const response = await fetch(path, {
    method: options.method ?? (options.body === undefined ? 'GET' : 'POST'),
    headers: options.body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: 'no-store',
  });
  const payload = (await response.json().catch(() => null)) as
    { data: T } | { error: { code: string; message: string } } | null;

  if (!response.ok || payload === null || 'error' in payload) {
    const error = payload && 'error' in payload ? payload.error : null;
    throw new ApiError(
      error?.code ?? 'NETWORK_ERROR',
      error?.message ?? `Request failed: ${response.status}`,
    );
  }
  return payload.data;
}

export function formatMoney(amount: number): string {
  return `€${amount.toFixed(2)}`;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong';
}

export function errorCode(error: unknown): string | undefined {
  return error instanceof ApiError ? error.code : undefined;
}
