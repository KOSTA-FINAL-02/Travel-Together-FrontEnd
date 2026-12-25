import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { AppText } from '@/components/app-text';
import { formatNumber } from '@/components/expense/format-won';
import {
  Colors,
  FontFamily,
  FontSize,
  Radius,
  Spacing,
} from '@/constants/theme';

/** 서버가 받는 금액의 상한(int) */
export const MAX_AMOUNT = 2147483647;

type AmountInputProps = {
  value: number;
  onChange: (value: number) => void;
  accessibilityLabel: string;
  /** large: 밑줄이 있는 큰 입력, small: 정산 인원별 작은 입력 */
  variant?: 'large' | 'small';
  isDisabled?: boolean;
  onFocus?: TextInputProps['onFocus'];
};

/** 숫자만 받는 금액 입력창. 오른쪽에 '원'을 붙입니다. 0 이면 비어 보입니다. */
export function AmountInput({
  value,
  onChange,
  accessibilityLabel,
  variant = 'large',
  isDisabled = false,
  onFocus,
}: AmountInputProps) {
  const isLarge = variant === 'large';

  return (
    <View style={styles.row}>
      <TextInput
        accessibilityLabel={accessibilityLabel}
        editable={!isDisabled}
        onFocus={onFocus}
        keyboardType="number-pad"
        placeholder="0"
        placeholderTextColor={Colors.textHint}
        value={value === 0 ? '' : formatNumber(value)}
        onChangeText={text =>
          onChange(Math.min(Number(text.replace(/\D/g, '')), MAX_AMOUNT))
        }
        style={[
          styles.input,
          isLarge ? styles.large : styles.small,
          isDisabled && styles.disabled,
        ]}
      />
      <AppText style={isLarge ? styles.largeUnit : styles.smallUnit}>
        원
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  input: {
    fontFamily: FontFamily.base,
    color: Colors.black,
  },
  large: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 2,
    borderBottomColor: Colors.main,
    fontSize: FontSize.xl,
    fontWeight: '700',
  },
  small: {
    width: 100,
    minHeight: 40,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.sm,
    backgroundColor: Colors.background,
    fontSize: FontSize.title,
    textAlign: 'right',
  },
  disabled: { color: Colors.textHint },
  largeUnit: {
    fontSize: FontSize.title,
    fontWeight: '700',
    color: Colors.black,
  },
  smallUnit: { fontSize: FontSize.title, color: Colors.black },
});
