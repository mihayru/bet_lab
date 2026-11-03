'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatMoney } from '@/client/api';
import { useSession } from './SessionProvider';

export function Header() {
  const { user, wallet, loading, logout } = useSession();
  const router = useRouter();

  async function handleLogout() {
    await logout();
    router.push('/');
  }

  return (
    <header className="header" data-testid="header">
      <Link href="/" className="logo" data-testid="header-logo">
        Bet<span>Lab</span>
      </Link>
      <nav className="nav" data-testid="header-nav">
        <Link href="/" data-testid="nav-events">
          Events
        </Link>
        <Link href="/history" data-testid="nav-history">
          My bets
        </Link>
        <Link href="/wallet" data-testid="nav-wallet">
          Wallet
        </Link>
      </nav>
      <div className="header-account">
        {loading ? null : user && wallet ? (
          <>
            <div className="balances" data-testid="header-balances">
              <span data-testid="header-real-balance">{formatMoney(wallet.realBalance)}</span>
              <span className="bonus" data-testid="header-bonus-balance">
                +{formatMoney(wallet.bonusBalance)} bonus
              </span>
            </div>
            <span className="muted email" data-testid="header-user-email">
              {user.email}
            </span>
            <button className="btn btn-ghost" onClick={handleLogout} data-testid="logout-button">
              Log out
            </button>
          </>
        ) : (
          <>
            <Link href="/login" className="btn btn-ghost" data-testid="login-link">
              Log in
            </Link>
            <Link href="/register" className="btn btn-primary" data-testid="register-link">
              Sign up
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
