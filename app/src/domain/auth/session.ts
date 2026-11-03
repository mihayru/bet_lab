import type { NextRequest, NextResponse } from 'next/server';
import { DomainError, ErrorCode } from '@/lib/errors';
import { verifyToken } from './token';

export const SESSION_COOKIE = 'betlab_token';

/** Accepts `Authorization: Bearer <jwt>` (API clients) or the session cookie (browser). */
export async function requireUserId(req: NextRequest): Promise<string> {
  const header = req.headers.get('authorization');
  const bearer = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : undefined;
  const token = bearer ?? req.cookies.get(SESSION_COOKIE)?.value;

  const userId = token ? await verifyToken(token) : null;
  if (!userId) {
    throw new DomainError(ErrorCode.Unauthorized, 'Authentication required');
  }
  return userId;
}

export function setSessionCookie(response: NextResponse, token: string): NextResponse {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24,
  });
  return response;
}

export function clearSessionCookie(response: NextResponse): NextResponse {
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
