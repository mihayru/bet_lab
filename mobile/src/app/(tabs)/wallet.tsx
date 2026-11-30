import { useFocusEffect } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { toErrorInfo, type ErrorInfo } from '@/api/client';
import type { BonusDto, WalletDto } from '@/api/types';
import { BonusCard } from '@/components/BonusCard';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { LoginRequired } from '@/components/LoginRequired';
import { FormCard } from '@/components/FormCard';
import { ErrorMessage, SuccessMessage } from '@/components/Messages';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { formatMoney, parseAmount } from '@/lib/format';
import { useSingleFlight } from '@/lib/use-single-flight';
import { useSession } from '@/session/SessionProvider';
import { colors } from '@/theme';

type Message = { kind: 'success'; text: string } | { kind: 'error'; error: ErrorInfo };

export default function WalletScreen(): ReactNode {
  const { status, wallet } = useSession();
  if (status === 'loading') {
    return null;
  }
  return status === 'authenticated' && wallet ? <Wallet wallet={wallet} /> : <LoginRequired />;
}

function Wallet({ wallet }: { wallet: WalletDto }): ReactNode {
  const { request, refreshWallet } = useSession();
  const [bonuses, setBonuses] = useState<BonusDto[] | null>(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [message, setMessage] = useState<Message | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadBonuses = useCallback(async () => {
    try {
      setBonuses(await request<BonusDto[]>('/api/bonuses'));
    } catch (caught) {
      setMessage({ kind: 'error', error: toErrorInfo(caught) });
    }
  }, [request]);

  useFocusEffect(
    useCallback(() => {
      void loadBonuses();
      void refreshWallet().catch(() => undefined);
      // A message belongs to the operation that produced it: drop it when the tab is left,
      // so a stale "Deposit successful" never shows up next to a new operation.
      return () => setMessage(null);
    }, [loadBonuses, refreshWallet]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadBonuses(), refreshWallet().catch(() => undefined)]);
    setRefreshing(false);
  }, [loadBonuses, refreshWallet]);

  /** Runs one money operation; the API checks every rule, the app shows its answer. */
  const operate = useCallback(
    async (action: () => Promise<unknown>, success: string) => {
      setMessage(null);
      try {
        await action();
        setMessage({ kind: 'success', text: success });
      } catch (caught) {
        setMessage({ kind: 'error', error: toErrorInfo(caught) });
      }
      await Promise.all([refreshWallet().catch(() => undefined), loadBonuses()]);
    },
    [refreshWallet, loadBonuses],
  );
  const [run, busy] = useSingleFlight(operate);

  const deposit = (): Promise<void> =>
    run(async () => {
      await request('/api/wallet/deposit', { body: { amount: parseAmount(depositAmount) } });
      setDepositAmount('');
    }, 'Deposit successful');

  const withdraw = (): Promise<void> =>
    run(async () => {
      await request('/api/wallet/withdraw', { body: { amount: parseAmount(withdrawAmount) } });
      setWithdrawAmount('');
    }, 'Withdrawal successful');

  const optIn = (bonus: BonusDto): Promise<void> =>
    run(() => request(`/api/bonuses/${bonus.id}/opt-in`, { method: 'POST' }), 'Bonus activated');

  const optOut = (bonus: BonusDto): Promise<void> =>
    run(() => request(`/api/bonuses/${bonus.id}/opt-out`, { method: 'POST' }), 'Bonus forfeited');

  return (
    <Screen testID="wallet-screen" onRefresh={() => void onRefresh()} refreshing={refreshing}>
      <Text style={styles.title}>Wallet</Text>
      <Card style={styles.balances}>
        <Balance label="Real balance" testID="wallet-real-balance" amount={wallet.realBalance} />
        <Balance label="Bonus balance" testID="wallet-bonus-balance" amount={wallet.bonusBalance} />
        <Balance label="Total" testID="wallet-total-balance" amount={wallet.totalBalance} />
      </Card>

      {message?.kind === 'success' && (
        <SuccessMessage testID="wallet-success" text={message.text} />
      )}
      {message?.kind === 'error' && <ErrorMessage testID="wallet-error" error={message.error} />}

      <FormCard testID="deposit-form">
        <Text style={styles.subtitle}>Deposit</Text>
        <TextField
          testID="deposit-amount-input"
          label="Amount (€)"
          value={depositAmount}
          onChangeText={setDepositAmount}
          keyboardType="decimal-pad"
          placeholder="0.00"
        />
        <Button
          testID="deposit-submit-button"
          title="Deposit"
          variant="primary"
          disabled={busy}
          onPress={() => void deposit()}
        />
      </FormCard>

      <FormCard testID="withdraw-form">
        <Text style={styles.subtitle}>Withdraw</Text>
        <TextField
          testID="withdraw-amount-input"
          label="Amount (€)"
          value={withdrawAmount}
          onChangeText={setWithdrawAmount}
          keyboardType="decimal-pad"
          placeholder="0.00"
        />
        <Button
          testID="withdraw-submit-button"
          title="Withdraw"
          disabled={busy}
          onPress={() => void withdraw()}
        />
      </FormCard>

      <View testID="bonus-list" style={styles.bonuses}>
        <Text style={styles.subtitle}>Bonuses</Text>
        {bonuses?.length === 0 && (
          <Text testID="bonus-empty" style={styles.muted}>
            No bonuses.
          </Text>
        )}
        {bonuses?.map((bonus) => (
          <BonusCard
            key={bonus.id}
            bonus={bonus}
            disabled={busy}
            onOptIn={(target) => void optIn(target)}
            onOptOut={(target) => void optOut(target)}
          />
        ))}
      </View>
    </Screen>
  );
}

function Balance({
  label,
  testID,
  amount,
}: {
  label: string;
  testID: string;
  amount: number;
}): ReactNode {
  return (
    <View style={styles.balance}>
      <Text style={styles.muted}>{label}</Text>
      <Text testID={testID} style={styles.amount}>
        {formatMoney(amount)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  muted: {
    color: colors.muted,
    fontSize: 13,
  },
  balances: {
    gap: 8,
  },
  balance: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  amount: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
  },
  bonuses: {
    gap: 10,
  },
});
