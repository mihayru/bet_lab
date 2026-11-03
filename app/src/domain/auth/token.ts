import { SignJWT, jwtVerify } from 'jose';
import { config } from '@/lib/config';

const TOKEN_TTL = '24h';

function secretKey(): Uint8Array {
  return new TextEncoder().encode(config.jwtSecret);
}

export async function signToken(userId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(TOKEN_TTL)
    .sign(secretKey());
}

/** Returns the user id, or null for a missing, malformed or expired token. */
export async function verifyToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] });
    return payload.sub ?? null;
  } catch {
    return null;
  }
}
