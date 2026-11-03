import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { config } from './config';
import { DomainError, ErrorCode } from './errors';

/**
 * Every API response uses one envelope:
 *   success → { data: T }
 *   failure → { error: { code, message, details? } }
 */
export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ data }, { status });
}

export function errorResponse(error: unknown): NextResponse {
  if (error instanceof DomainError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message, details: error.details } },
      { status: error.status },
    );
  }
  console.error(error);
  return NextResponse.json(
    { error: { code: ErrorCode.InternalError, message: 'Unexpected server error' } },
    { status: 500 },
  );
}

export type RouteContext<P extends Record<string, string> = Record<string, string>> = {
  params: Promise<P>;
};

type Handler<P extends Record<string, string>> = (
  req: NextRequest,
  ctx: RouteContext<P>,
) => Promise<Response>;

/** Wraps a route handler so thrown DomainErrors become enveloped error responses. */
export function route<P extends Record<string, string> = Record<string, string>>(
  handler: Handler<P>,
): Handler<P> {
  return async (req, ctx) => {
    try {
      return await handler(req, ctx);
    } catch (error) {
      return errorResponse(error);
    }
  };
}

/** Same as route(), but the endpoint does not exist unless TEST_MODE=true. */
export function testRoute<P extends Record<string, string> = Record<string, string>>(
  handler: Handler<P>,
): Handler<P> {
  return route<P>(async (req, ctx) => {
    if (!config.testMode) {
      throw new DomainError(ErrorCode.NotFound, 'Not found');
    }
    return handler(req, ctx);
  });
}

export async function parseBody<S extends z.ZodType>(
  req: NextRequest,
  schema: S,
): Promise<z.infer<S>> {
  let raw: unknown;
  try {
    const text = await req.text();
    raw = text.length === 0 ? {} : JSON.parse(text);
  } catch {
    throw new DomainError(ErrorCode.ValidationError, 'Request body must be valid JSON');
  }
  return parseWith(schema, raw);
}

export function parseQuery<S extends z.ZodType>(req: NextRequest, schema: S): z.infer<S> {
  return parseWith(schema, Object.fromEntries(req.nextUrl.searchParams));
}

export function parseId(value: string): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new DomainError(ErrorCode.NotFound, `Resource ${value} not found`);
  }
  return id;
}

function parseWith<S extends z.ZodType>(schema: S, raw: unknown): z.infer<S> {
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new DomainError(ErrorCode.ValidationError, 'Request validation failed', {
      issues: result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }
  return result.data;
}
