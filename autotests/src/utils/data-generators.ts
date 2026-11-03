import { randomUUID } from 'node:crypto';

export interface Credentials {
  email: string;
  password: string;
}

/** Unique per call, so parallel tests never collide on the unique email constraint. */
export function generateEmail(prefix = 'player'): string {
  return `${prefix}.${randomUUID()}@betlab.test`;
}

/** Satisfies the app's password policy: 8+ characters with a letter and a digit. */
export function generatePassword(): string {
  return `Pw${randomUUID().replaceAll('-', '').slice(0, 10)}7`;
}

export function generateCredentials(): Credentials {
  return { email: generateEmail(), password: generatePassword() };
}
