import { createEvent, createEventSchema } from '@/domain/events/events.service';
import { ok, parseBody, testRoute } from '@/lib/http';

export const POST = testRoute(async (req) =>
  ok(await createEvent(await parseBody(req, createEventSchema)), 201),
);
