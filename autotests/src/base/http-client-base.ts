import type { APIRequestContext } from '@playwright/test';
import type { z } from 'zod';
import { logger } from '@utils/logger';
import { ApiResponse } from './api-response';

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
type QueryValue = string | number | boolean;

export interface RequestOptions {
  /** JWT of the acting player; sent as `Authorization: Bearer`. */
  token?: string;
  data?: unknown;
  /** Query string; undefined values are left out. */
  params?: Record<string, QueryValue | undefined>;
}

function definedOnly(params: Record<string, QueryValue | undefined>): Record<string, QueryValue> {
  const query: Record<string, QueryValue> = {};
  for (const [name, value] of Object.entries(params)) {
    if (value !== undefined) {
      query[name] = value;
    }
  }
  return query;
}

/**
 * Thin typed layer over Playwright's APIRequestContext.
 * Feature clients describe endpoints; this class sends requests and validates the envelope.
 */
export abstract class HttpClientBase {
  constructor(private readonly _request: APIRequestContext) {}

  protected get<S extends z.ZodType>(
    url: string,
    schema: S,
    options: RequestOptions = {},
  ): Promise<ApiResponse<z.infer<S>>> {
    return this._send('GET', url, schema, options);
  }

  protected post<S extends z.ZodType>(
    url: string,
    schema: S,
    options: RequestOptions = {},
  ): Promise<ApiResponse<z.infer<S>>> {
    return this._send('POST', url, schema, options);
  }

  protected patch<S extends z.ZodType>(
    url: string,
    schema: S,
    options: RequestOptions = {},
  ): Promise<ApiResponse<z.infer<S>>> {
    return this._send('PATCH', url, schema, options);
  }

  private async _send<S extends z.ZodType>(
    method: HttpMethod,
    url: string,
    schema: S,
    { token, data, params }: RequestOptions,
  ): Promise<ApiResponse<z.infer<S>>> {
    const endpoint = `${method} ${url}`;
    const response = await this._request.fetch(url, {
      method,
      data,
      params: params && definedOnly(params),
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    logger.debug(`${endpoint} → ${response.status()}`);
    return ApiResponse.parse(endpoint, response, schema);
  }
}
