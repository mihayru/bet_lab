'use client';

import { useEffect, useState } from 'react';
import type { EventDto, SelectionDto } from '@/domain/events/events.service';
import { apiFetch, errorMessage } from '@/client/api';
import { BetSlip, type SlipSelection } from '@/components/BetSlip';
import { EventCard } from '@/components/EventCard';

export default function EventsPage() {
  const [events, setEvents] = useState<EventDto[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selections, setSelections] = useState<SlipSelection[]>([]);

  useEffect(() => {
    apiFetch<EventDto[]>('/api/events')
      .then(setEvents)
      .catch((error: unknown) => setLoadError(errorMessage(error)));
  }, []);

  // Clicking a selected price removes it; another price of the same event replaces it.
  function handleSelect(event: EventDto, picked: SelectionDto) {
    setSelections((current) => {
      if (current.some((item) => item.selectionId === picked.id)) {
        return current.filter((item) => item.selectionId !== picked.id);
      }
      const added: SlipSelection = {
        selectionId: picked.id,
        eventId: event.id,
        outcome: picked.outcome,
        odds: picked.odds,
        eventName: event.name,
      };
      const sameEvent = current.findIndex((item) => item.eventId === event.id);
      if (sameEvent === -1) {
        return [...current, added];
      }
      return current.map((item, index) => (index === sameEvent ? added : item));
    });
  }

  function handleRemove(selectionId: number) {
    setSelections((current) => current.filter((item) => item.selectionId !== selectionId));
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
            selectedId={selections.find((item) => item.eventId === event.id)?.selectionId ?? null}
            onSelect={handleSelect}
          />
        ))}
      </section>
      <BetSlip selections={selections} onRemove={handleRemove} onClear={() => setSelections([])} />
    </div>
  );
}
