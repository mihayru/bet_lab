import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { EventDto, SelectionDto } from '@/api/types';
import { useSession } from '@/session/SessionProvider';
import { applyCurrentOdds, toggleSelection, type SlipSelection } from './slip';

interface SportsbookState {
  /** null until the first load. */
  events: EventDto[] | null;
  loadEvents: () => Promise<void>;
  /** After ODDS_CHANGED: reloads events and puts the current odds into the slip. */
  reloadOddsIntoSlip: () => Promise<void>;
  selections: SlipSelection[];
  toggle: (event: EventDto, selection: SelectionDto) => void;
  remove: (eventId: number) => void;
  clear: () => void;
}

const SportsbookContext = createContext<SportsbookState | null>(null);

/** Events and the bet slip, shared by the Events tab and the bet slip screen. */
export function SportsbookProvider({ children }: { children: ReactNode }): ReactNode {
  const { request } = useSession();
  const [events, setEvents] = useState<EventDto[] | null>(null);
  const [selections, setSelections] = useState<SlipSelection[]>([]);

  const loadEvents = useCallback(async () => {
    setEvents(await request<EventDto[]>('/api/events'));
  }, [request]);

  const reloadOddsIntoSlip = useCallback(async () => {
    const fresh = await request<EventDto[]>('/api/events');
    setEvents(fresh);
    setSelections((current) => applyCurrentOdds(current, fresh));
  }, [request]);

  const toggle = useCallback((event: EventDto, selection: SelectionDto) => {
    setSelections((current) => toggleSelection(current, event, selection));
  }, []);

  const remove = useCallback((eventId: number) => {
    setSelections((current) => current.filter((item) => item.eventId !== eventId));
  }, []);

  const clear = useCallback(() => setSelections([]), []);

  const value = useMemo(
    () => ({ events, loadEvents, reloadOddsIntoSlip, selections, toggle, remove, clear }),
    [events, loadEvents, reloadOddsIntoSlip, selections, toggle, remove, clear],
  );
  return <SportsbookContext.Provider value={value}>{children}</SportsbookContext.Provider>;
}

export function useSportsbook(): SportsbookState {
  const context = useContext(SportsbookContext);
  if (!context) {
    throw new Error('useSportsbook must be used inside SportsbookProvider');
  }
  return context;
}
