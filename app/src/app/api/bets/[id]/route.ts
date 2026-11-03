import { requireUserId } from '@/domain/auth/session';
import { getBet } from '@/domain/betting/bet.service';
import { ok, parseId, route } from '@/lib/http';

export const dynamic = 'force-dynamic';

export const GET = route<{ id: string }>(async (req, { params }) => {
  const userId = await requireUserId(req);
  return ok(await getBet(userId, parseId((await params).id)));
});
