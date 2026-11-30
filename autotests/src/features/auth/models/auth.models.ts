import { z } from 'zod';
import { IsoDateTimeSchema } from '@shared/schemas/common.schema';

// Strict: an extra field such as passwordHash in the response fails the contract.
export const UserSchema = z.strictObject({
  id: z.string().min(1),
  email: z.email(),
  createdAt: IsoDateTimeSchema,
});

export const AuthResponseSchema = z.strictObject({
  user: UserSchema,
  token: z.jwt(),
});

export const LogoutResponseSchema = z.strictObject({ loggedOut: z.literal(true) });

export const CredentialsRequestSchema = z.object({
  email: z.string(),
  password: z.string(),
});

export type User = z.infer<typeof UserSchema>;
export type AuthResponse = z.infer<typeof AuthResponseSchema>;
export type LogoutResponse = z.infer<typeof LogoutResponseSchema>;
export type CredentialsRequest = z.input<typeof CredentialsRequestSchema>;
