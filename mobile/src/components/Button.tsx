import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '@/theme';

interface ButtonProps {
  testID: string;
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'ghost';
  size?: 'normal' | 'small';
  disabled?: boolean;
  selected?: boolean;
}

/**
 * A button holds a single Text without its own testID. A Pressable is one accessibility
 * element, so on iOS nested testIDs would be merged into it and lost; the title is the
 * element's text, which tests read through the button's testID.
 */
export function Button({
  testID,
  title,
  onPress,
  variant = 'ghost',
  size = 'normal',
  disabled = false,
  selected,
}: ButtonProps): ReactNode {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && styles.primary,
        size === 'small' && styles.small,
        (disabled || pressed) && styles.dimmed,
      ]}
    >
      <Text
        style={[
          styles.title,
          variant === 'primary' && styles.primaryTitle,
          size === 'small' && styles.smallTitle,
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: 'transparent',
  },
  primary: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  small: {
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  dimmed: {
    opacity: 0.5,
  },
  title: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  primaryTitle: {
    color: colors.accentText,
  },
  smallTitle: {
    fontSize: 13,
  },
});
