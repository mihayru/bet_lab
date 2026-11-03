import { enabledBugs } from '@/lib/bugs';
import { config } from '@/lib/config';
import { ok, route } from '@/lib/http';

export const dynamic = 'force-dynamic';

export const GET = route(async () =>
  ok({ status: 'ok', testMode: config.testMode, bugs: enabledBugs() }),
);
