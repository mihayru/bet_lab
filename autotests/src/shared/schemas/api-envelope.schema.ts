import { z } from 'zod';
import { ErrorCode } from '@shared/enums/error-code.enum';

export const ApiErrorSchema = z.strictObject({
  code: z.enum(ErrorCode),
  message: z.string().min(1),
  details: z.unknown().optional(),
});

export const ErrorEnvelopeSchema = z.strictObject({ error: ApiErrorSchema });

export function successEnvelope<S extends z.ZodType>(
  data: S,
): z.ZodObject<{ data: S }, z.core.$strict> {
  return z.strictObject({ data });
}

export type ApiError = z.infer<typeof ApiErrorSchema>;
export type ErrorEnvelope = z.infer<typeof ErrorEnvelopeSchema>;
export type SuccessEnvelope<T> = { data: T };
