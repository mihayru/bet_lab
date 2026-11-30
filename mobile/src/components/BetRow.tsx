import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ErrorInfo } from '@/api/client';
import type { BetDto } from '@/api/types';
import { formatMoney, formatOdds, formatStatus } from '@/lib/format';
import { colors, radius } from '@/theme';
import { Button } from './Button';
import { ErrorMessage } from './Messages';

const STATUS_COLOR: Record<string, string> = {
  OPEN: colors.accent,
  WON: colors.success,
  LOST: colors.danger,
};

interface BetRowProps {
  bet: BetDto;
  cashoutDisabled: boolean;
  cashoutError: ErrorInfo | null;
  onCashout: (bet: BetDto) => void;
}

export function BetRow({ bet, cashoutDisabled, cashoutError, onCashout }: BetRowProps): ReactNode {
  const id = bet.id;
  return (
    <View testID={`bet-row-${id}`} style={styles.row}>
      <View style={styles.top}>
        <Text testID={`bet-row-event-${id}`} style={styles.event}>
          {bet.legs.map((leg) => leg.eventName).join(', ')}
        </Text>
        <Text
          testID={`bet-row-status-${id}`}
          style={[styles.status, { color: STATUS_COLOR[bet.status] ?? colors.text }]}
        >
          {formatStatus(bet.status)}
        </Text>
      </View>
      <View style={styles.details}>
        <Text style={styles.muted}>#{id} · </Text>
        <Text testID={`bet-row-type-${id}`} style={styles.muted}>
          {bet.type}
        </Text>
        <Text style={styles.muted}> · </Text>
        <Text testID={`bet-row-outcome-${id}`} style={styles.muted}>
          {bet.legs.map((leg) => leg.outcome).join(', ')}
        </Text>
        <Text style={styles.muted}> @ </Text>
        <Text testID={`bet-row-odds-${id}`} style={styles.muted}>
          {formatOdds(bet.totalOdds)}
        </Text>
      </View>
      <View style={styles.money}>
        <Text testID={`bet-row-stake-${id}`} style={styles.stake}>
          {formatMoney(bet.stake)}
        </Text>
        <Text testID={`bet-row-payout-${id}`} style={styles.muted}>
          {bet.payout === null
            ? `to win ${formatMoney(bet.potentialPayout)}`
            : `paid ${formatMoney(bet.payout)}`}
        </Text>
      </View>
      {bet.cashoutAmount !== null && (
        <Button
          testID={`bet-row-cashout-button-${id}`}
          title={`Cash out ${formatMoney(bet.cashoutAmount)}`}
          size="small"
          disabled={cashoutDisabled}
          onPress={() => onCashout(bet)}
        />
      )}
      {cashoutError && <ErrorMessage testID={`bet-row-cashout-error-${id}`} error={cashoutError} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius,
    padding: 14,
    gap: 6,
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  event: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  status: {
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.surface2,
  },
  details: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  muted: {
    color: colors.muted,
    fontSize: 13,
  },
  money: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  stake: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
});
