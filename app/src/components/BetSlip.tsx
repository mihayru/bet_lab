'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import type { BetDto } from '@/domain/betting/bet.mapper';
import { apiFetch, errorCode, errorMessage, formatMoney } from '@/client/api';
import { useSession } from './SessionProvider';

export interface SlipSelection {
  selectionId: number;
  outcome: string;
  odds: number;
  eventName: string;
}

interface BetSlipProps {
  selection: SlipSelection | null;
  onClear: () => void;
}

/** Single-bet slip. On narrow screens it docks to the bottom and expands like a sheet. */
export function BetSlip({ selection, onClear }: BetSlipProps) {
  const { user, refresh } = useSession();
  const [stake, setStake] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);
  const [placedBet, setPlacedBet] = useState<BetDto | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const stakeValue = Number(stake);
  const potentialPayout =
    selection && stakeValue > 0 ? Math.round(stakeValue * selection.odds * 100) / 100 : 0;
  const count = selection ? 1 : 0;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!selection) {
      return;
    }
    setSubmitting(true);
    setError(null);
    setPlacedBet(null);
    try {
      const bet = await apiFetch<BetDto>('/api/bets', {
        body: {
          type: 'SINGLE',
          stake: stakeValue,
          selections: [{ selectionId: selection.selectionId, odds: selection.odds }],
        },
      });
      setPlacedBet(bet);
      setStake('');
      onClear();
      await refresh();
    } catch (caught) {
      setError({ message: errorMessage(caught), code: errorCode(caught) });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <aside className={`bet-slip${expanded ? ' expanded' : ''}`} data-testid="bet-slip">
      <button
        type="button"
        className="bet-slip-header"
        onClick={() => setExpanded((value) => !value)}
        aria-expanded={expanded}
        data-testid="bet-slip-toggle"
      >
        <span>Bet slip</span>
        <span className="badge" data-testid="bet-slip-count">
          {count}
        </span>
      </button>

      <div className="bet-slip-body">
        {placedBet && (
          <p
            className="success"
            role="status"
            data-testid="bet-slip-success"
            data-bet-id={placedBet.id}
          >
            Bet placed: {formatMoney(placedBet.stake)} @ {placedBet.totalOdds.toFixed(2)}
          </p>
        )}

        {!selection ? (
          <p className="muted" data-testid="bet-slip-empty">
            Click on odds to add a selection.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="form" data-testid="bet-slip-form">
            <div className="slip-selection" data-testid="bet-slip-selection">
              <div>
                <div data-testid="bet-slip-selection-event">{selection.eventName}</div>
                <div className="muted small" data-testid="bet-slip-selection-outcome">
                  {selection.outcome}
                </div>
              </div>
              <strong data-testid="bet-slip-selection-odds">{selection.odds.toFixed(2)}</strong>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                aria-label="Remove selection"
                onClick={onClear}
                data-testid="bet-slip-remove-selection"
              >
                ×
              </button>
            </div>

            <label>
              Stake (€)
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                value={stake}
                onChange={(e) => setStake(e.target.value)}
                data-testid="bet-slip-stake-input"
              />
            </label>
            <div className="slip-row">
              <span className="muted">Potential payout</span>
              <strong data-testid="bet-slip-potential-payout">
                {formatMoney(potentialPayout)}
              </strong>
            </div>

            {error && (
              <p
                className="error"
                role="alert"
                data-testid="bet-slip-error"
                data-error-code={error.code}
              >
                {error.message}
              </p>
            )}

            {user ? (
              <button
                className="btn btn-primary"
                type="submit"
                disabled={submitting || !(stakeValue > 0)}
                data-testid="bet-slip-place-button"
              >
                Place bet
              </button>
            ) : (
              <p className="muted small" data-testid="bet-slip-login-prompt">
                <Link href="/login">Log in</Link> to place a bet.
              </p>
            )}
          </form>
        )}
      </div>
    </aside>
  );
}
