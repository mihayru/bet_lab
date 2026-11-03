'use client';

import type { EventDto, SelectionDto } from '@/domain/events/events.service';

const OUTCOME_LABEL: Record<string, string> = { HOME: '1', DRAW: 'X', AWAY: '2' };

interface EventCardProps {
  event: EventDto;
  selectedId: number | null;
  onSelect: (event: EventDto, selection: SelectionDto) => void;
}

export function EventCard({ event, selectedId, onSelect }: EventCardProps) {
  const startsAt = new Date(event.startsAt);
  return (
    <article className="event-card" data-testid="event-card" data-event-id={event.id}>
      <div className="event-info">
        <span className="muted small" data-testid="event-league">
          {event.league}
        </span>
        <span className="event-name" data-testid="event-name">
          {event.name}
        </span>
        <time className="muted small" dateTime={event.startsAt} data-testid="event-start-time">
          {startsAt.toLocaleString('en-GB', {
            weekday: 'short',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </time>
      </div>
      <div className="odds-row">
        {event.market.selections.map((selection) => (
          <button
            key={selection.id}
            type="button"
            className={`odds-button${selectedId === selection.id ? ' selected' : ''}`}
            aria-pressed={selectedId === selection.id}
            onClick={() => onSelect(event, selection)}
            data-testid={`odds-button-${selection.outcome}`}
            data-selection-id={selection.id}
          >
            <span className="muted small">{OUTCOME_LABEL[selection.outcome]}</span>
            <span data-testid="odds-value">{selection.odds.toFixed(2)}</span>
          </button>
        ))}
      </div>
    </article>
  );
}
