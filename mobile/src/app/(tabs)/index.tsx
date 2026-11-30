import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { toErrorInfo, type ErrorInfo } from '@/api/client';
import { useSportsbook } from '@/betting/SportsbookProvider';
import { Button } from '@/components/Button';
import { EventCard } from '@/components/EventCard';
import { ErrorMessage } from '@/components/Messages';
import { colors } from '@/theme';

export default function EventsScreen(): ReactNode {
  const router = useRouter();
  const { events, loadEvents, selections, toggle } = useSportsbook();
  const [error, setError] = useState<ErrorInfo | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    () =>
      loadEvents().then(
        () => setError(null),
        (caught: unknown) => setError(toErrorInfo(caught)),
      ),
    [loadEvents],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return (
    <View style={styles.screen}>
      <ScrollView
        testID="events-list"
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor={colors.muted}
            colors={[colors.accent]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        <Text style={styles.title}>Football · Match result (1X2)</Text>
        {error && <ErrorMessage testID="events-error" error={error} />}
        {events === null && !error && (
          <Text testID="events-loading" style={styles.muted}>
            Loading events…
          </Text>
        )}
        {events?.length === 0 && (
          <Text testID="events-empty" style={styles.muted}>
            No open events.
          </Text>
        )}
        {events?.map((event) => (
          <EventCard
            key={event.id}
            event={event}
            selectedId={selections.find((item) => item.eventId === event.id)?.selectionId ?? null}
            onSelect={toggle}
          />
        ))}
      </ScrollView>

      <View testID="bet-slip-bar" style={styles.slipBar}>
        <Text style={styles.slipTitle}>Bet slip</Text>
        <Text testID="bet-slip-count" style={styles.badge}>
          {selections.length}
        </Text>
        <View style={styles.spacer} />
        <Button
          testID="bet-slip-toggle"
          title="Open slip"
          variant={selections.length > 0 ? 'primary' : 'ghost'}
          size="small"
          onPress={() => router.navigate('/slip')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: 16,
    gap: 10,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  muted: {
    color: colors.muted,
    fontSize: 14,
  },
  slipBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.surface2,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  slipTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  badge: {
    minWidth: 24,
    paddingHorizontal: 7,
    borderRadius: 12,
    overflow: 'hidden',
    textAlign: 'center',
    backgroundColor: colors.accent,
    color: colors.accentText,
    fontWeight: '700',
  },
  spacer: {
    flex: 1,
  },
});
