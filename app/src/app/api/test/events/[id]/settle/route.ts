import { settleEvent, settleEventSchema } from '@/domain/betting/settlement.service';
import { ok, parseBody, parseId, testRoute } from '@/lib/http';

export const POST = testRoute<{ id: string }>(async (req, { params }) => {
  const { result } = await parseBody(req, settleEventSchema);
  return ok(await settleEvent(parseId((await params).id), result));
});
