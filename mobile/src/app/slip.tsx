import { Stack, useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ApiError, ErrorCode, toErrorInfo, type ErrorInfo } from '@/api/client';
import type { BetDto } from '@/api/types';
import { betTypeOf, potentialPayoutOf, totalOddsOf } from '@/betting/slip';
import { useSportsbook } from '@/betting/SportsbookProvider';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { FormCard } from '@/components/FormCard';
import { ErrorMessage, SuccessMessage } from '@/components/Messages';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { formatMoney, formatOdds, parseAmount } from '@/lib/format';
import { useSingleFlight } from '@/lib/use-single-flight';
import { useSession } from '@/session/SessionProvider';
import { colors } from '@/theme';

export default function BetSlipScreen(): ReactNode {
  const router = useRouter();
  const { status, request, refreshWallet } = useSession();
  const { selections, remove, clear, reloadOddsIntoSlip } = useSportsbook();
  const [stake, setStake] = useState('');
  const [error, setError] = useState<ErrorInfo | null>(null);
  const [placedBet, setPlacedBet] = useState<BetDto | null>(null);

  const stakeValue = parseAmount(stake);
  const count = selections.length;
  const betType = betTypeOf(selections);
  const totalOdds = totalOddsOf(selections);
  const potentialPayout = potentialPayoutOf(selections, stakeValue);

  async function place(): Promise<void> {
    if (selections.length === 0) {
      return;
    }
    setError(null);
    setPlacedBet(null);
    try {
      const bet = await request<BetDto>('/api/bets', {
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
      clear();
      await refreshWallet();
    } catch (caught) {
      setError(toErrorInfo(caught));
      // Owner's rule: after ODDS_CHANGED the slip takes the current prices,
      // so the same bet can be sent again with one more tap.
      if (caught instanceof ApiError && caught.code === ErrorCode.OddsChanged) {
        await reloadOddsIntoSlip().catch(() => undefined);
      }
    }
  }
  const [handlePlace, placing] = useSingleFlight(place);

  return (
    <Screen testID="bet-slip">
      {/* An explicit close button: a swipe-down is the only other way out on iOS. */}
      <Stack.Screen
        options={{
          headerRight: () => (
            <Button
              testID="bet-slip-close"
              title="Close"
              size="small"
              onPress={() => router.back()}
            />
          ),
        }}
      />
      {placedBet && (
        <Card>
          <SuccessMessage
            testID="bet-slip-success"
            text={`${placedBet.type === 'MULTI' ? 'Multi' : 'Single'} placed: ${formatMoney(placedBet.stake)} @ ${formatOdds(placedBet.totalOdds)}`}
          />
          <Text testID="bet-slip-success-bet-id" style={styles.muted}>
            Bet #{placedBet.id}
          </Text>
        </Card>
      )}

      {count === 0 ? (
        <Text testID="bet-slip-empty" style={styles.muted}>
          Tap on odds to add a selection.
        </Text>
      ) : (
        <FormCard>
          {selections.map((item) => (
            <View
              key={item.eventId}
              testID={`bet-slip-selection-${item.eventId}`}
              style={styles.selection}
            >
              <View style={styles.selectionInfo}>
                <Text testID={`bet-slip-selection-event-${item.eventId}`} style={styles.text}>
                  {item.eventName}
                </Text>
                <Text testID={`bet-slip-selection-outcome-${item.eventId}`} style={styles.muted}>
                  {item.outcome}
                </Text>
              </View>
              <Text testID={`bet-slip-selection-odds-${item.eventId}`} style={styles.strong}>
                {formatOdds(item.odds)}
              </Text>
              <Button
                testID={`bet-slip-remove-selection-${item.eventId}`}
                title="Remove"
                size="small"
                onPress={() => remove(item.eventId)}
              />
            </View>
          ))}

          <View style={styles.row}>
            <Text style={styles.muted}>Bet type</Text>
            <Text testID="bet-slip-bet-type" style={styles.strong}>
              {betType === 'MULTI' ? `Multi (${count})` : 'Single'}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.muted}>Total odds</Text>
            <Text testID="bet-slip-total-odds" style={styles.strong}>
              {formatOdds(totalOdds)}
            </Text>
          </View>

          <TextField
            testID="bet-slip-stake-input"
            label="Stake (€)"
            value={stake}
            onChangeText={setStake}
            keyboardType="decimal-pad"
            placeholder="0.00"
          />
          <View style={styles.row}>
            <Text style={styles.muted}>Potential payout</Text>
            <Text testID="bet-slip-potential-payout" style={styles.strong}>
              {formatMoney(potentialPayout)}
            </Text>
          </View>

          {error && <ErrorMessage testID="bet-slip-error" error={error} />}

          {status === 'authenticated' ? (
            <Button
              testID="bet-slip-place-button"
              title="Place bet"
              variant="primary"
              disabled={placing || !(stakeValue > 0)}
              onPress={() => void handlePlace()}
            />
          ) : (
            <View testID="bet-slip-login-prompt" style={styles.loginPrompt}>
              <Text style={styles.muted}>Log in to place a bet.</Text>
              <Button
                testID="bet-slip-login-link"
                title="Log in"
                size="small"
                onPress={() => router.navigate('/login')}
              />
            </View>
          )}
        </FormCard>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: {
    color: colors.text,
    fontSize: 15,
  },
  muted: {
    color: colors.muted,
    fontSize: 14,
  },
  strong: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  selection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    backgroundColor: colors.bg,
    borderRadius: 8,
  },
  selectionInfo: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  loginPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
