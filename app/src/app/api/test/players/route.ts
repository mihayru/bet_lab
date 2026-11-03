import { createPlayer, createPlayerSchema } from '@/domain/test-data/test-data.service';
import { ok, parseBody, testRoute } from '@/lib/http';

export const POST = testRoute(async (req) =>
  ok(await createPlayer(await parseBody(req, createPlayerSchema)), 201),
);
