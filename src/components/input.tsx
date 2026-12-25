import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { AppText } from '@/components/app-text';
import {
  Colors,
  FontFamily,
  FontSize,
  Radius,
  Spacing,
} from '@/constants/theme';

type InputProps = TextInputProps & {
  label?: string;
  error?: string;
  /** 큰 라벨 뒤에 * 를 붙입니다 (회원가입 프레임) */
  required?: boolean;
};

export function Input({ label, error, required, style, ...props }: InputProps) {
  return (
    <View style={styles.container}>
      {label ? (
        <View style={styles.labelRow}>
          <AppText style={[styles.label, required && styles.requiredLabel]}>
            {label}
          </AppText>
          {required ? <AppText style={styles.asterisk}>*</AppText> : null}
        </View>
      ) : null}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={Colors.textHint}
        style={[styles.input, error ? styles.inputError : null, style]}
        {...props}
      />
      {error ? <AppText style={styles.error}>{error}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.sm },
  labelRow: { flexDirection: 'row', gap: Spacing.xs },
  label: { fontSize: FontSize.sm, color: Colors.textLabel },
  requiredLabel: { fontSize: FontSize.title, color: Colors.black },
  asterisk: { fontSize: FontSize.sm, color: Colors.black },
  input: {
    minHeight: 48,
    paddingHorizontal: Spacing.sm + Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.stroke,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
    fontFamily: FontFamily.base,
    fontSize: FontSize.title,
    color: Colors.text,
  },
  inputError: { borderColor: Colors.errorText },
  error: { fontSize: FontSize.body, color: Colors.errorText },
});
