import bcrypt from 'bcryptjs';
import { z } from 'zod';
import type { User } from '@prisma/client';
import { prisma, transaction } from '@/lib/db';
import { DomainError, ErrorCode } from '@/lib/errors';
import { createWelcomeOffer } from '@/domain/bonus/bonus.service';
import { signToken } from './token';

const BCRYPT_ROUNDS = 10;

export const credentialsSchema = z.object({
  email: z
    .email({ error: 'Email must be a valid email address' })
    .transform((v) => v.toLowerCase()),
  password: z
    .string({ error: 'Password is required' })
    .min(8, { error: 'Password must be at least 8 characters' })
    .max(72, { error: 'Password must be at most 72 characters' })
    .regex(/[A-Za-z]/, { error: 'Password must contain a letter' })
    .regex(/\d/, { error: 'Password must contain a digit' }),
});

export const loginSchema = z.object({
  email: z.string().transform((v) => v.toLowerCase()),
  password: z.string(),
});

export type Credentials = z.infer<typeof credentialsSchema>;

export interface UserDto {
  id: string;
  email: string;
  createdAt: string;
}

export interface AuthResult {
  user: UserDto;
  token: string;
}

export function toUserDto(user: User): UserDto {
  return { id: user.id, email: user.email, createdAt: user.createdAt.toISOString() };
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/** Registration also offers the welcome bonus; the player opts in from the wallet page. */
export async function register({ email, password }: Credentials): Promise<AuthResult> {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new DomainError(ErrorCode.EmailTaken, 'A user with this email already exists');
  }

  const passwordHash = await hashPassword(password);
  const user = await transaction(async (tx) => {
    const created = await tx.user.create({ data: { email, passwordHash } });
    await createWelcomeOffer(tx, created.id);
    return created;
  });

  return { user: toUserDto(user), token: await signToken(user.id) };
}

export async function login({
  email,
  password,
}: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  const user = await prisma.user.findUnique({ where: { email } });
  // Same error for unknown email and wrong password: do not leak which emails exist.
  const valid = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !valid) {
    throw new DomainError(ErrorCode.InvalidCredentials, 'Invalid email or password');
  }
  return { user: toUserDto(user), token: await signToken(user.id) };
}

export async function getUser(userId: string): Promise<UserDto> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new DomainError(ErrorCode.Unauthorized, 'Authentication required');
  }
  return toUserDto(user);
}
