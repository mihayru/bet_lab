import { requireUserId } from '@/domain/auth/session';
import { listBonuses } from '@/domain/bonus/bonus.service';
import { ok, route } from '@/lib/http';

export const dynamic = 'force-dynamic';

export const GET = route(async (req) => ok(await listBonuses(await requireUserId(req))));
