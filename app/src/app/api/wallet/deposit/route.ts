import { requireUserId } from '@/domain/auth/session';
import { deposit, depositSchema } from '@/domain/wallet/wallet.service';
import { ok, parseBody, route } from '@/lib/http';

export const POST = route(async (req) => {
  const userId = await requireUserId(req);
  const { amount } = await parseBody(req, depositSchema);
  return ok(await deposit(userId, amount));
});
