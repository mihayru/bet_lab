import { requireUserId } from '@/domain/auth/session';
import { optOut } from '@/domain/bonus/bonus.service';
import { ok, parseId, route } from '@/lib/http';

export const POST = route<{ id: string }>(async (req, { params }) => {
  const userId = await requireUserId(req);
  return ok(await optOut(userId, parseId((await params).id)));
});
