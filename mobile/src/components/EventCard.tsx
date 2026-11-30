import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { EventDto, SelectionDto } from '@/api/types';
import { formatOdds } from '@/lib/format';
import { colors, radius } from '@/theme';

const OUTCOME_LABEL: Record<string, string> = { HOME: '1', DRAW: 'X', AWAY: '2' };

interface EventCardProps {
  event: EventDto;
  selectedId: number | null;
  onSelect: (event: EventDto, selection: SelectionDto) => void;
}

function formatStart(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', {
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function EventCard({ event, selectedId, onSelect }: EventCardProps): ReactNode {
  return (
    <View testID={`event-card-${event.id}`} style={styles.card}>
      <Text testID={`event-league-${event.id}`} style={styles.muted}>
        {event.league}
      </Text>
      <Text testID={`event-name-${event.id}`} style={styles.name}>
        {event.name}
      </Text>
      <Text testID={`event-start-time-${event.id}`} style={styles.muted}>
        {formatStart(event.startsAt)}
      </Text>
      <View style={styles.oddsRow}>
        {event.market.selections.map((selection) => {
          const selected = selectedId === selection.id;
          return (
            <View key={selection.id} style={styles.oddsCell}>
              <Text style={styles.outcome}>{OUTCOME_LABEL[selection.outcome]}</Text>
              {/* The button's only text is the price, so tests read the odds from it. */}
              <Pressable
                testID={`odds-button-${event.id}-${selection.outcome}`}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => onSelect(event, selection)}
                style={({ pressed }) => [
                  styles.oddsButton,
                  selected && styles.oddsSelected,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.odds, selected && styles.oddsTextSelected]}>
                  {formatOdds(selection.odds)}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius,
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 2,
  },
  muted: {
    color: colors.muted,
    fontSize: 13,
  },
  name: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  oddsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  oddsCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  outcome: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  oddsButton: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface2,
  },
  oddsSelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  pressed: {
    opacity: 0.7,
  },
  odds: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  oddsTextSelected: {
    color: colors.accentText,
  },
});
