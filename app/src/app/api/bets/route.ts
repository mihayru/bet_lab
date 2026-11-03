import { requireUserId } from '@/domain/auth/session';
import { placeBet, placeBetSchema } from '@/domain/betting/bet.service';
import { getHistory, historyQuerySchema } from '@/domain/history/history.service';
import { ok, parseBody, parseQuery, route } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Bet history: ?status=OPEN|WON|LOST|VOID|CASHED_OUT&page=N, 20 per page, newest first. */
export const GET = route(async (req) => {
  const userId = await requireUserId(req);
  return ok(await getHistory(userId, parseQuery(req, historyQuerySchema)));
});

export const POST = route(async (req) => {
  const userId = await requireUserId(req);
  return ok(await placeBet(userId, await parseBody(req, placeBetSchema)), 201);
});
