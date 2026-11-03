'use client';

import { useEffect, useState } from 'react';
import type { EventDto, SelectionDto } from '@/domain/events/events.service';
import { apiFetch, errorMessage } from '@/client/api';
import { BetSlip, type SlipSelection } from '@/components/BetSlip';
import { EventCard } from '@/components/EventCard';

export default function EventsPage() {
  const [events, setEvents] = useState<EventDto[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selection, setSelection] = useState<SlipSelection | null>(null);

  useEffect(() => {
    apiFetch<EventDto[]>('/api/events')
      .then(setEvents)
      .catch((error: unknown) => setLoadError(errorMessage(error)));
  }, []);

  // Singles only for now: picking another price replaces the selection, clicking it again removes it.
  function handleSelect(event: EventDto, picked: SelectionDto) {
    setSelection((current) =>
      current?.selectionId === picked.id
        ? null
        : {
            selectionId: picked.id,
            outcome: picked.outcome,
            odds: picked.odds,
            eventName: event.name,
          },
    );
  }

  return (
    <div className="sportsbook">
      <section className="events" data-testid="events-list">
        <h1>Football · Match result (1X2)</h1>
        {loadError && (
          <p className="error" data-testid="events-error">
            {loadError}
          </p>
        )}
        {events === null && !loadError && (
          <p className="muted" data-testid="events-loading">
            Loading events…
          </p>
        )}
        {events?.length === 0 && (
          <p className="muted" data-testid="events-empty">
            No open events.
          </p>
        )}
        {events?.map((event) => (
          <EventCard
            key={event.id}
            event={event}
            selectedId={selection?.selectionId ?? null}
            onSelect={handleSelect}
          />
        ))}
      </section>
      <BetSlip selection={selection} onClear={() => setSelection(null)} />
    </div>
  );
}
