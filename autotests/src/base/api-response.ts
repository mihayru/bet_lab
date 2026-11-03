import type { APIResponse } from '@playwright/test';
import { z } from 'zod';
import {
  ErrorEnvelopeSchema,
  successEnvelope,
  type ApiError,
  type ErrorEnvelope,
  type SuccessEnvelope,
} from '@shared/schemas/api-envelope.schema';

export class ContractError extends Error {
  constructor(endpoint: string, status: number, details: string) {
    super(`Response contract violated by ${endpoint} (HTTP ${status}):\n${details}`);
    this.name = 'ContractError';
  }
}

/**
 * A response whose body already passed the Zod contract:
 * 2xx bodies must match `{ data: <schema> }`, everything else must match the error envelope.
 * Reading `data` on an error response (or `error` on a success) throws with the full body,
 * so a failing test shows what the server actually said.
 */
export class ApiResponse<T> {
  private constructor(
    public readonly endpoint: string,
    public readonly status: number,
    private readonly _body: SuccessEnvelope<T> | ErrorEnvelope,
  ) {}

  public static async parse<S extends z.ZodType>(
    endpoint: string,
    response: APIResponse,
    dataSchema: S,
  ): Promise<ApiResponse<z.infer<S>>> {
    const status = response.status();
    const text = await response.text();

    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      throw new ContractError(endpoint, status, `Body is not JSON: ${text.slice(0, 500)}`);
    }

    const schema = response.ok() ? successEnvelope(dataSchema) : ErrorEnvelopeSchema;
    const result = schema.safeParse(json);
    if (!result.success) {
      throw new ContractError(
        endpoint,
        status,
        `${z.prettifyError(result.error)}\nBody: ${text.slice(0, 1000)}`,
      );
    }
    return new ApiResponse<z.infer<S>>(
      endpoint,
      status,
      result.data as SuccessEnvelope<z.infer<S>> | ErrorEnvelope,
    );
  }

  public get isSuccess(): boolean {
    return 'data' in this._body;
  }

  public get data(): T {
    if (!('data' in this._body)) {
      throw new Error(
        `Expected a success body from ${this.endpoint}, got HTTP ${this.status}: ${JSON.stringify(this._body.error)}`,
      );
    }
    return this._body.data;
  }

  public get error(): ApiError {
    if (!('error' in this._body)) {
      throw new Error(
        `Expected an error body from ${this.endpoint}, got HTTP ${this.status}: ${JSON.stringify(this._body.data)}`,
      );
    }
    return this._body.error;
  }
}
