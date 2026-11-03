import { resetDatabase } from '@/domain/test-data/test-data.service';
import { ok, testRoute } from '@/lib/http';

export const POST = testRoute(async () => ok(await resetDatabase()));
