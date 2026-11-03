import { requireUserId } from '@/domain/auth/session';
import { withdraw, withdrawSchema } from '@/domain/wallet/wallet.service';
import { ok, parseBody, route } from '@/lib/http';

export const POST = route(async (req) => {
  const userId = await requireUserId(req);
  const { amount } = await parseBody(req, withdrawSchema);
  return ok(await withdraw(userId, amount));
});
