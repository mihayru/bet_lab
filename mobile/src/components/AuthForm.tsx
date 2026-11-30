import { Link, useRouter } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { StyleSheet, Text } from 'react-native';
import { toErrorInfo, type ErrorInfo } from '@/api/client';
import { useSingleFlight } from '@/lib/use-single-flight';
import { useSession } from '@/session/SessionProvider';
import { colors } from '@/theme';
import { Button } from './Button';
import { FormCard } from './FormCard';
import { ErrorMessage } from './Messages';
import { Screen } from './Screen';
import { TextField } from './TextField';

export function AuthForm({ mode }: { mode: 'login' | 'register' }): ReactNode {
  const router = useRouter();
  const { signIn, expired } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<ErrorInfo | null>(null);
  const isRegister = mode === 'register';

  const submit = useCallback(async () => {
    setError(null);
    try {
      await signIn(mode, email, password);
      // New players land on the wallet to see the welcome bonus offer.
      router.dismissTo(isRegister ? '/wallet' : '/');
    } catch (caught) {
      setError(toErrorInfo(caught));
    }
  }, [signIn, mode, email, password, router, isRegister]);
  const [handleSubmit, submitting] = useSingleFlight(submit);

  return (
    <Screen testID="auth-screen">
      <FormCard testID="auth-form">
        <Text testID="auth-title" style={styles.title}>
          {isRegister ? 'Create account' : 'Log in'}
        </Text>
        {expired && !isRegister && (
          <Text testID="auth-session-expired" style={styles.muted}>
            Your session has ended. Please log in again.
          </Text>
        )}
        <TextField
          testID="auth-email-input"
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          // No autofill: iOS would offer saved logins and strong passwords over the
          // fields, which gets in the way of UI automation.
          autoComplete="off"
          textContentType="none"
          returnKeyType="next"
        />
        <TextField
          testID="auth-password-input"
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          textContentType="none"
          returnKeyType="go"
          onSubmitEditing={() => void handleSubmit()}
        />
        {isRegister && (
          <Text testID="auth-password-hint" style={styles.muted}>
            At least 8 characters, with a letter and a digit.
          </Text>
        )}
        {error && <ErrorMessage testID="auth-error" error={error} />}
        <Button
          testID="auth-submit-button"
          title={isRegister ? 'Sign up' : 'Log in'}
          variant="primary"
          disabled={submitting}
          onPress={() => void handleSubmit()}
        />
        <Text style={styles.muted}>
          {isRegister ? 'Already have an account?' : 'New to BetLab?'}
        </Text>
        <Link
          href={isRegister ? '/login' : '/register'}
          replace
          testID="auth-switch-link"
          style={styles.link}
        >
          {isRegister ? 'Log in' : 'Create an account'}
        </Link>
      </FormCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
  },
  muted: {
    color: colors.muted,
    fontSize: 13,
  },
  link: {
    color: colors.accent,
    fontSize: 15,
    fontWeight: '600',
  },
});
