import { login, loginSchema } from '@/domain/auth/auth.service';
import { setSessionCookie } from '@/domain/auth/session';
import { ok, parseBody, route } from '@/lib/http';

export const POST = route(async (req) => {
  const result = await login(await parseBody(req, loginSchema));
  return setSessionCookie(ok(result), result.token);
});
