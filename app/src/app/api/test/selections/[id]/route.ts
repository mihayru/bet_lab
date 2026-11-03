import { updateOdds, updateOddsSchema } from '@/domain/events/events.service';
import { ok, parseBody, parseId, testRoute } from '@/lib/http';

export const PATCH = testRoute<{ id: string }>(async (req, { params }) => {
  const { odds } = await parseBody(req, updateOddsSchema);
  return ok(await updateOdds(parseId((await params).id), odds));
});
