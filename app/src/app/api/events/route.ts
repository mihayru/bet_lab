import { listOpenEvents } from '@/domain/events/events.service';
import { ok, route } from '@/lib/http';

export const dynamic = 'force-dynamic';

export const GET = route(async () => ok(await listOpenEvents()));
