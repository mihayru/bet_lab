'use client';

import { useEffect, useState } from 'react';
import type { HistoryPage } from '@/domain/history/history.service';
import { apiFetch, errorMessage, formatMoney } from '@/client/api';
import { LoginRequired } from '@/components/LoginRequired';
import { useSession } from '@/components/SessionProvider';

const STATUS_FILTERS = ['', 'OPEN', 'WON', 'LOST', 'VOID', 'CASHED_OUT'] as const;

export default function HistoryPage() {
  const { user, loading } = useSession();
  const [status, setStatus] = useState<string>('');
  const [page, setPage] = useState(1);
  const [history, setHistory] = useState<HistoryPage | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      return;
    }
    const params = new URLSearchParams({ page: String(page) });
    if (status) {
      params.set('status', status);
    }
    apiFetch<HistoryPage>(`/api/bets?${params}`)
      .then((result) => {
        setHistory(result);
        setError(null);
      })
      .catch((caught: unknown) => setError(errorMessage(caught)));
  }, [user, status, page]);

  if (loading) {
    return null;
  }
  if (!user) {
    return <LoginRequired />;
  }

  return (
    <div className="stack" data-testid="history-page">
      <div className="toolbar">
        <h1>My bets</h1>
        <label className="inline">
          Status
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            data-testid="history-status-filter"
          >
            {STATUS_FILTERS.map((value) => (
              <option key={value} value={value}>
                {value === '' ? 'All' : value.replace('_', ' ')}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <p className="error" data-testid="history-error">
          {error}
        </p>
      )}

      {history && history.items.length === 0 && (
        <p className="muted card" data-testid="history-empty">
          No bets yet.
        </p>
      )}

      {history && history.items.length > 0 && (
        <ul className="bet-list" data-testid="history-list">
          {history.items.map((bet) => (
            <li
              key={bet.id}
              className="card bet-row"
              data-testid="bet-row"
              data-bet-id={bet.id}
              data-status={bet.status}
            >
              <div>
                <div data-testid="bet-row-event">
                  {bet.legs.map((leg) => leg.eventName).join(', ')}
                </div>
                <div className="muted small">
                  #{bet.id} · {bet.type} ·{' '}
                  <span data-testid="bet-row-outcome">
                    {bet.legs.map((leg) => leg.outcome).join(', ')}
                  </span>{' '}
                  @ <span data-testid="bet-row-odds">{bet.totalOdds.toFixed(2)}</span>
                </div>
              </div>
              <div className="bet-row-money">
                <span data-testid="bet-row-stake">{formatMoney(bet.stake)}</span>
                <span className="muted small" data-testid="bet-row-payout">
                  {bet.payout === null
                    ? `to win ${formatMoney(bet.potentialPayout)}`
                    : `paid ${formatMoney(bet.payout)}`}
                </span>
              </div>
              <span
                className={`status status-${bet.status.toLowerCase()}`}
                data-testid="bet-row-status"
              >
                {bet.status.replace('_', ' ')}
              </span>
            </li>
          ))}
        </ul>
      )}

      {history && (
        <nav className="pagination" data-testid="history-pagination">
          <button
            className="btn btn-ghost"
            disabled={page <= 1}
            onClick={() => setPage((value) => value - 1)}
            data-testid="history-prev-page"
          >
            Previous
          </button>
          <span data-testid="history-page-indicator">
            Page {history.page} of {history.totalPages}
          </span>
          <span className="muted small" data-testid="history-total">
            {history.total} bets
          </span>
          <button
            className="btn btn-ghost"
            disabled={page >= history.totalPages}
            onClick={() => setPage((value) => value + 1)}
            data-testid="history-next-page"
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
