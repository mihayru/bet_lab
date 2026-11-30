import type { ReactNode } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors } from '@/theme';
import { useOnFieldFocus } from './FormCard';

interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  testID: string;
  label: string;
}

export function TextField({ label, onFocus, ...input }: TextFieldProps): ReactNode {
  const onFieldFocus = useOnFieldFocus();
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        style={styles.input}
        onFocus={(event) => {
          onFieldFocus?.();
          onFocus?.(event);
        }}
        {...input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 4,
  },
  label: {
    color: colors.muted,
    fontSize: 13,
  },
  input: {
    color: colors.text,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
});
