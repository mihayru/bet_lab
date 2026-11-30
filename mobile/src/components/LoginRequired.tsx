import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme';
import { Button } from './Button';
import { Card } from './Card';

export function LoginRequired(): ReactNode {
  const router = useRouter();
  return (
    <View style={styles.screen}>
      <Card testID="login-required">
        <Text style={styles.text}>You need to be logged in to see this page.</Text>
        <Button
          testID="login-required-link"
          title="Log in"
          variant="primary"
          onPress={() => router.navigate('/login')}
        />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 16,
    backgroundColor: colors.bg,
  },
  text: {
    color: colors.text,
    fontSize: 15,
  },
});
