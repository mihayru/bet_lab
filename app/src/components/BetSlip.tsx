'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import type { BetDto } from '@/domain/betting/bet.mapper';
import { apiFetch, errorCode, errorMessage, formatMoney } from '@/client/api';
import { useSession } from './SessionProvider';

export interface SlipSelection {
  selectionId: number;
  eventId: number;
  outcome: string;
  odds: number;
  eventName: string;
}

interface BetSlipProps {
  selections: SlipSelection[];
  onRemove: (selectionId: number) => void;
  onClear: () => void;
}

/** Same rounding as the API: total odds to 2 decimals, payout to the cent. */
function totalOddsOf(selections: SlipSelection[]): number {
  return Math.round(selections.reduce((total, item) => total * item.odds, 1) * 100) / 100;
}

/**
 * Bet slip: one selection is a single, two or more are a multi.
 * On narrow screens it docks to the bottom and expands like a sheet.
 */
export function BetSlip({ selections, onRemove, onClear }: BetSlipProps) {
  const { user, refresh } = useSession();
  const [stake, setStake] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);
  const [placedBet, setPlacedBet] = useState<BetDto | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const stakeValue = Number(stake);
  const count = selections.length;
  const betType = count > 1 ? 'MULTI' : 'SINGLE';
  const totalOdds = totalOddsOf(selections);
  const potentialPayout =
    count > 0 && stakeValue > 0 ? Math.round(stakeValue * totalOdds * 100) / 100 : 0;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (count === 0) {
      return;
    }
    setSubmitting(true);
    setError(null);
    setPlacedBet(null);
    try {
      const bet = await apiFetch<BetDto>('/api/bets', {
        body: {
          type: betType,
          stake: stakeValue,
          selections: selections.map((item) => ({
            selectionId: item.selectionId,
            odds: item.odds,
          })),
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

      <div className="bet-slip-body" data-testid="bet-slip-body">
        {placedBet && (
          <p
            className="success"
            role="status"
            data-testid="bet-slip-success"
            data-bet-id={placedBet.id}
          >
            {placedBet.type === 'MULTI' ? 'Multi' : 'Single'} placed: {formatMoney(placedBet.stake)}{' '}
            @ {placedBet.totalOdds.toFixed(2)}
          </p>
        )}

        {count === 0 ? (
          <p className="muted" data-testid="bet-slip-empty">
            Click on odds to add a selection.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="form" data-testid="bet-slip-form">
            <ul className="slip-selections" data-testid="bet-slip-selections">
              {selections.map((item) => (
                <li
                  key={item.selectionId}
                  className="slip-selection"
                  data-testid="bet-slip-selection"
                  data-selection-id={item.selectionId}
                  data-event-id={item.eventId}
                >
                  <div>
                    <div data-testid="bet-slip-selection-event">{item.eventName}</div>
                    <div className="muted small" data-testid="bet-slip-selection-outcome">
                      {item.outcome}
                    </div>
                  </div>
                  <strong data-testid="bet-slip-selection-odds">{item.odds.toFixed(2)}</strong>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    aria-label={`Remove ${item.eventName} ${item.outcome}`}
                    onClick={() => onRemove(item.selectionId)}
                    data-testid="bet-slip-remove-selection"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>

            <div className="slip-row">
              <span className="muted">Bet type</span>
              <strong data-testid="bet-slip-bet-type" data-bet-type={betType}>
                {betType === 'MULTI' ? `Multi (${count})` : 'Single'}
              </strong>
            </div>
            <div className="slip-row">
              <span className="muted">Total odds</span>
              <strong data-testid="bet-slip-total-odds">{totalOdds.toFixed(2)}</strong>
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
