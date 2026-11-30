import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ErrorInfo } from '@/api/client';
import { colors } from '@/theme';

/** API error: the message (`<testID>`) and, as a separate element, its code (`<testID>-code`). */
export function ErrorMessage({ testID, error }: { testID: string; error: ErrorInfo }): ReactNode {
  return (
    <View style={styles.box} accessibilityRole="alert">
      <Text testID={testID} style={styles.error}>
        {error.message}
      </Text>
      <Text testID={`${testID}-code`} style={styles.code}>
        {error.code}
      </Text>
    </View>
  );
}

export function SuccessMessage({ testID, text }: { testID: string; text: string }): ReactNode {
  return (
    <Text testID={testID} style={styles.success}>
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: 2,
  },
  error: {
    color: colors.danger,
    fontSize: 14,
  },
  code: {
    color: colors.danger,
    fontSize: 12,
    fontFamily: 'monospace',
    opacity: 0.8,
  },
  success: {
    color: colors.success,
    fontSize: 14,
  },
});
