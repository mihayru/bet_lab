import { requireUserId } from '@/domain/auth/session';
import { cashOut } from '@/domain/betting/bet.service';
import { ok, parseId, route } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Cash-out of the player's own OPEN bet: 404 for someone else's bet, 409 BET_NOT_OPEN otherwise. */
export const POST = route<{ id: string }>(async (req, { params }) => {
  const userId = await requireUserId(req);
  return ok(await cashOut(userId, parseId((await params).id)));
});
