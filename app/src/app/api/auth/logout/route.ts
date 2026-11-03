import { clearSessionCookie } from '@/domain/auth/session';
import { ok, route } from '@/lib/http';

export const POST = route(async () => clearSessionCookie(ok({ loggedOut: true })));
