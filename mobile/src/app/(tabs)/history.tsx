import { useFocusEffect } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { toErrorInfo, type ErrorInfo } from '@/api/client';
import { BET_STATUSES, type BetDto, type BetStatus, type HistoryPage } from '@/api/types';
import { BetRow } from '@/components/BetRow';
import { Button } from '@/components/Button';
import { LoginRequired } from '@/components/LoginRequired';
import { ErrorMessage } from '@/components/Messages';
import { Screen } from '@/components/Screen';
import { formatStatus } from '@/lib/format';
import { useSingleFlight } from '@/lib/use-single-flight';
import { useSession } from '@/session/SessionProvider';
import { colors } from '@/theme';

type Filter = BetStatus | 'ALL';
const FILTERS: Filter[] = ['ALL', ...BET_STATUSES];

export default function HistoryScreen(): ReactNode {
  const { status } = useSession();
  if (status === 'loading') {
    return null;
  }
  return status === 'authenticated' ? <History /> : <LoginRequired />;
}

function History(): ReactNode {
  const { request, refreshWallet } = useSession();
  const [filter, setFilter] = useState<Filter>('ALL');
  const [page, setPage] = useState(1);
  const [history, setHistory] = useState<HistoryPage | null>(null);
  const [error, setError] = useState<ErrorInfo | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [cashoutError, setCashoutError] = useState<{ betId: number; error: ErrorInfo } | null>(
    null,
  );

  const load = useCallback(async () => {
    const query = filter === 'ALL' ? `page=${page}` : `page=${page}&status=${filter}`;
    try {
      setHistory(await request<HistoryPage>(`/api/bets?${query}`));
      setError(null);
    } catch (caught) {
      setError(toErrorInfo(caught));
    }
  }, [request, filter, page]);

  // Reload every time the tab is shown: a bet may have been placed on the Events tab.
  useFocusEffect(
    useCallback(() => {
      void load();
      return () => setCashoutError(null);
    }, [load]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([load(), refreshWallet().catch(() => undefined)]);
    setRefreshing(false);
  }, [load, refreshWallet]);

  const cashout = useCallback(
    async (bet: BetDto) => {
      setCashoutError(null);
      try {
        await request<BetDto>(`/api/bets/${bet.id}/cashout`, { method: 'POST' });
        await refreshWallet();
      } catch (caught) {
        setCashoutError({ betId: bet.id, error: toErrorInfo(caught) });
      }
      // Reload either way: after an error the offer may have changed or the bet may be settled.
      await load();
    },
    [request, refreshWallet, load],
  );
  const [handleCashout, cashingOut] = useSingleFlight(cashout);

  function selectFilter(value: Filter): void {
    setFilter(value);
    setPage(1);
  }

  return (
    <Screen testID="history-screen" onRefresh={() => void onRefresh()} refreshing={refreshing}>
      <Text style={styles.title}>My bets</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
      >
        {FILTERS.map((value) => (
          <Button
            key={value}
            testID={`history-status-filter-${value}`}
            title={value === 'ALL' ? 'All' : formatStatus(value)}
            size="small"
            variant={filter === value ? 'primary' : 'ghost'}
            selected={filter === value}
            onPress={() => selectFilter(value)}
          />
        ))}
      </ScrollView>

      {error && <ErrorMessage testID="history-error" error={error} />}

      {history && history.items.length === 0 && (
        <Text testID="history-empty" style={styles.muted}>
          No bets yet.
        </Text>
      )}

      {history?.items.map((bet) => (
        <BetRow
          key={bet.id}
          bet={bet}
          cashoutDisabled={cashingOut}
          cashoutError={cashoutError?.betId === bet.id ? cashoutError.error : null}
          onCashout={(target) => void handleCashout(target)}
        />
      ))}

      {history && (
        <View testID="history-pagination" style={styles.pagination}>
          <Button
            testID="history-prev-page"
            title="Previous"
            size="small"
            disabled={page <= 1}
            onPress={() => setPage((value) => value - 1)}
          />
          <View style={styles.pageInfo}>
            <Text testID="history-page-indicator" style={styles.text}>
              Page {history.page} of {history.totalPages}
            </Text>
            <Text testID="history-total" style={styles.muted}>
              {history.total} bets
            </Text>
          </View>
          <Button
            testID="history-next-page"
            title="Next"
            size="small"
            disabled={page >= history.totalPages}
            onPress={() => setPage((value) => value + 1)}
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  filters: {
    gap: 8,
  },
  text: {
    color: colors.text,
    fontSize: 14,
  },
  muted: {
    color: colors.muted,
    fontSize: 13,
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  pageInfo: {
    alignItems: 'center',
  },
});
