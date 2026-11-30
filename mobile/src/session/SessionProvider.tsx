import { useRouter } from 'expo-router';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ApiError, apiRequest, ErrorCode, type RequestOptions } from '@/api/client';
import type { AuthResult, UserDto, WalletDto } from '@/api/types';
import { clearToken, loadToken, saveToken } from './token-storage';

type Status = 'loading' | 'guest' | 'authenticated';

interface SessionState {
  status: Status;
  user: UserDto | null;
  wallet: WalletDto | null;
  /** Set when the API answered 401 to a request with a token. Cleared on the next login. */
  expired: boolean;
  /** Every API call goes through here: adds the Bearer token, ends the session on 401. */
  request: <T>(path: string, options?: Omit<RequestOptions, 'token'>) => Promise<T>;
  signIn: (mode: 'login' | 'register', email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  /** Re-reads the balances shown in the header. Call after every money operation. */
  refreshWallet: () => Promise<void>;
}

const SessionContext = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: ReactNode }): ReactNode {
  const router = useRouter();
  const tokenRef = useRef<string | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<UserDto | null>(null);
  const [wallet, setWallet] = useState<WalletDto | null>(null);
  const [expired, setExpired] = useState(false);

  const endSession = useCallback(async () => {
    tokenRef.current = null;
    setUser(null);
    setWallet(null);
    setStatus('guest');
    await clearToken();
  }, []);

  const request = useCallback(
    async <T,>(path: string, options: Omit<RequestOptions, 'token'> = {}): Promise<T> => {
      const token = tokenRef.current;
      try {
        return await apiRequest<T>(path, { ...options, token });
      } catch (error) {
        // Only a request that carried a token can mean "session is over".
        // Login with a wrong password is also 401, but it is sent without a token.
        const unauthorized = error instanceof ApiError && error.status === 401;
        if (unauthorized && token !== null && tokenRef.current === token) {
          await endSession();
          setExpired(true);
          router.navigate('/login');
        }
        throw error;
      }
    },
    [endSession, router],
  );

  const refreshWallet = useCallback(async () => {
    if (tokenRef.current === null) {
      return;
    }
    setWallet(await request<WalletDto>('/api/wallet'));
  }, [request]);

  const startSession = useCallback(
    async (token: string) => {
      tokenRef.current = token;
      const [me, balance] = await Promise.all([
        request<UserDto>('/api/auth/me'),
        request<WalletDto>('/api/wallet'),
      ]);
      setUser(me);
      setWallet(balance);
      setStatus('authenticated');
    },
    [request],
  );

  const signIn = useCallback(
    async (mode: 'login' | 'register', email: string, password: string) => {
      const result = await apiRequest<AuthResult>(
        mode === 'register' ? '/api/auth/register' : '/api/auth/login',
        { body: { email, password } },
      );
      await saveToken(result.token);
      setExpired(false);
      await startSession(result.token);
    },
    [startSession],
  );

  const logout = useCallback(async () => {
    // The token lives only in the app, so logging out is forgetting it.
    // No cookie to clear: the API client never stores cookies.
    await endSession();
  }, [endSession]);

  // Restore the session saved by a previous launch.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const token = await loadToken();
      if (cancelled) {
        return;
      }
      if (token === null) {
        setStatus('guest');
        return;
      }
      try {
        await startSession(token);
      } catch (error) {
        // 401 is already handled in request(). If the API is down, keep the token and
        // stay a guest for now: the next launch or login tries again.
        if (!(error instanceof ApiError && error.code === ErrorCode.Unauthorized)) {
          tokenRef.current = null;
          setStatus('guest');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [startSession]);

  const value = useMemo(
    () => ({ status, user, wallet, expired, request, signIn, logout, refreshWallet }),
    [status, user, wallet, expired, request, signIn, logout, refreshWallet],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used inside SessionProvider');
  }
  return context;
}
