import { credentialsSchema, register } from '@/domain/auth/auth.service';
import { setSessionCookie } from '@/domain/auth/session';
import { ok, parseBody, route } from '@/lib/http';

export const POST = route(async (req) => {
  const result = await register(await parseBody(req, credentialsSchema));
  return setSessionCookie(ok(result, 201), result.token);
});
