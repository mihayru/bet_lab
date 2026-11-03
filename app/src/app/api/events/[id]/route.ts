import { getEvent } from '@/domain/events/events.service';
import { ok, parseId, route } from '@/lib/http';

export const dynamic = 'force-dynamic';

export const GET = route<{ id: string }>(async (_req, { params }) =>
  ok(await getEvent(parseId((await params).id))),
);
