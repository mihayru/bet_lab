import { getUser } from '@/domain/auth/auth.service';
import { requireUserId } from '@/domain/auth/session';
import { ok, route } from '@/lib/http';

export const dynamic = 'force-dynamic';

export const GET = route(async (req) => ok(await getUser(await requireUserId(req))));
