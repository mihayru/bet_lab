'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { BonusDto } from '@/domain/bonus/bonus.service';
import { apiFetch, errorCode, errorMessage, formatMoney } from '@/client/api';
import { LoginRequired } from '@/components/LoginRequired';
import { useSession } from '@/components/SessionProvider';

type Message = { kind: 'success' | 'error'; text: string; code?: string };

export default function WalletPage() {
  const { user, wallet, loading, refresh } = useSession();
  const [bonuses, setBonuses] = useState<BonusDto[]>([]);
  const [depositAmount, setDepositAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [message, setMessage] = useState<Message | null>(null);

  const loadBonuses = useCallback(async () => {
    setBonuses(await apiFetch<BonusDto[]>('/api/bonuses'));
  }, []);

  useEffect(() => {
    if (user) {
      void loadBonuses();
    }
  }, [user, loadBonuses]);

  async function run(action: () => Promise<unknown>, success: string) {
    setMessage(null);
    try {
      await action();
      setMessage({ kind: 'success', text: success });
      await Promise.all([refresh(), loadBonuses()]);
    } catch (error) {
      setMessage({ kind: 'error', text: errorMessage(error), code: errorCode(error) });
    }
  }

  function handleDeposit(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      await apiFetch('/api/wallet/deposit', { body: { amount: Number(depositAmount) } });
      setDepositAmount('');
    }, 'Deposit successful');
  }

  function handleWithdraw(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      await apiFetch('/api/wallet/withdraw', { body: { amount: Number(withdrawAmount) } });
      setWithdrawAmount('');
    }, 'Withdrawal successful');
  }

  if (loading) {
    return null;
  }
  if (!user || !wallet) {
    return <LoginRequired />;
  }

  return (
    <div className="stack" data-testid="wallet-page">
      <h1>Wallet</h1>
      <section className="card balances-grid">
        <div>
          <span className="muted small">Real balance</span>
          <strong data-testid="wallet-real-balance">{formatMoney(wallet.realBalance)}</strong>
        </div>
        <div>
          <span className="muted small">Bonus balance</span>
          <strong data-testid="wallet-bonus-balance">{formatMoney(wallet.bonusBalance)}</strong>
        </div>
        <div>
          <span className="muted small">Total</span>
          <strong data-testid="wallet-total-balance">{formatMoney(wallet.totalBalance)}</strong>
        </div>
      </section>

      {message && (
        <p
          className={message.kind}
          role={message.kind === 'error' ? 'alert' : 'status'}
          data-testid={message.kind === 'error' ? 'wallet-error' : 'wallet-success'}
          data-error-code={message.code}
        >
          {message.text}
        </p>
      )}

      <div className="two-columns">
        <form className="card form" onSubmit={handleDeposit} data-testid="deposit-form">
          <h2>Deposit</h2>
          <label>
            Amount (€)
            <input
              type="number"
              step="0.01"
              min="0"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              data-testid="deposit-amount-input"
            />
          </label>
          <button className="btn btn-primary" type="submit" data-testid="deposit-submit-button">
            Deposit
          </button>
        </form>

        <form className="card form" onSubmit={handleWithdraw} data-testid="withdraw-form">
          <h2>Withdraw</h2>
          <label>
            Amount (€)
            <input
              type="number"
              step="0.01"
              min="0"
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              data-testid="withdraw-amount-input"
            />
          </label>
          <button className="btn btn-ghost" type="submit" data-testid="withdraw-submit-button">
            Withdraw
          </button>
        </form>
      </div>

      <section className="stack" data-testid="bonus-list">
        <h2>Bonuses</h2>
        {bonuses.length === 0 && (
          <p className="muted" data-testid="bonus-empty">
            No bonuses.
          </p>
        )}
        {bonuses.map((bonus) => (
          <article
            key={bonus.id}
            className="card bonus-card"
            data-testid="bonus-card"
            data-bonus-id={bonus.id}
            data-status={bonus.status}
          >
            <div>
              <strong>Welcome bonus {formatMoney(bonus.amount)}</strong>
              <div className="muted small">
                Wager x{bonus.wagerMultiplier} ·{' '}
                <span data-testid="bonus-status">{bonus.status}</span>
                {bonus.expiresAt && (
                  <> · expires {new Date(bonus.expiresAt).toLocaleDateString('en-GB')}</>
                )}
              </div>
              {bonus.status === 'ACTIVE' && (
                <div className="progress" data-testid="bonus-wager-progress">
                  <div
                    className="progress-bar"
                    style={{ width: `${(bonus.wagerProgress / bonus.wagerRequirement) * 100}%` }}
                  />
                  <span className="small">
                    {formatMoney(bonus.wagerProgress)} / {formatMoney(bonus.wagerRequirement)}
                  </span>
                </div>
              )}
            </div>
            <div className="actions">
              {bonus.status === 'AVAILABLE' && (
                <button
                  className="btn btn-primary"
                  onClick={() =>
                    run(
                      () => apiFetch(`/api/bonuses/${bonus.id}/opt-in`, { method: 'POST' }),
                      'Bonus activated',
                    )
                  }
                  data-testid="bonus-opt-in-button"
                >
                  Opt in
                </button>
              )}
              {(bonus.status === 'AVAILABLE' || bonus.status === 'ACTIVE') && (
                <button
                  className="btn btn-ghost"
                  onClick={() =>
                    run(
                      () => apiFetch(`/api/bonuses/${bonus.id}/opt-out`, { method: 'POST' }),
                      'Bonus forfeited',
                    )
                  }
                  data-testid="bonus-opt-out-button"
                >
                  Opt out
                </button>
              )}
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
