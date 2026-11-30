import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatMoney } from '@/lib/format';
import { useSession } from '@/session/SessionProvider';
import { colors } from '@/theme';
import { Button } from './Button';

/** Shared header of all tabs: logo, real and bonus balance, log in / log out. */
export function AppHeader(): ReactNode {
  const { status, wallet, logout } = useSession();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View testID="header" style={[styles.header, { paddingTop: insets.top + 8 }]}>
      <Text style={styles.logo}>
        Bet<Text style={styles.logoAccent}>Lab</Text>
      </Text>
      <View style={styles.account}>
        {status === 'authenticated' && wallet ? (
          <>
            <View style={styles.balances}>
              <Text testID="header-real-balance" style={styles.real}>
                {formatMoney(wallet.realBalance)}
              </Text>
              <Text testID="header-bonus-balance" style={styles.bonus}>
                +{formatMoney(wallet.bonusBalance)} bonus
              </Text>
            </View>
            <Button testID="logout-button" title="Log out" size="small" onPress={logout} />
          </>
        ) : status === 'guest' ? (
          <>
            <Button
              testID="login-link"
              title="Log in"
              size="small"
              onPress={() => router.navigate('/login')}
            />
            <Button
              testID="register-link"
              title="Sign up"
              size="small"
              variant="primary"
              onPress={() => router.navigate('/register')}
            />
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    minHeight: 52,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  logo: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  logoAccent: {
    color: colors.accent,
  },
  account: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  balances: {
    alignItems: 'flex-end',
  },
  real: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 15,
  },
  bonus: {
    color: colors.accent,
    fontWeight: '600',
    fontSize: 12,
  },
});
