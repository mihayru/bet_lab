import { requireUserId } from '@/domain/auth/session';
import { getWallet } from '@/domain/wallet/wallet.service';
import { ok, route } from '@/lib/http';

export const dynamic = 'force-dynamic';

export const GET = route(async (req) => ok(await getWallet(await requireUserId(req))));
