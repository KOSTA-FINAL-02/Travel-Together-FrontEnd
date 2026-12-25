import { StyleSheet, View } from 'react-native';
import { useState } from 'react';

import { AppText } from '@/components/app-text';
import { AmountInput, MAX_AMOUNT } from '@/components/expense/amount-input';
import { formatWon } from '@/components/expense/format-won';
import { FormSheet } from '@/components/form-sheet';
import { PressableScale } from '@/components/pressable-scale';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

const ADD_STEPS = [
  { label: '+ 1만', value: 10000 },
  { label: '+ 5만', value: 50000 },
  { label: '+ 10만', value: 100000 },
] as const;

type BudgetSheetProps = {
  /** 내 예산 */
  budget: number;
  /** 내가 쓴 돈 */
  spent: number;
  /** 저장에 실패했을 때 시트 안에 보여 줄 안내 */
  errorMessage?: string | null;
  /** 저장 중에는 다시 누를 수 없습니다. */
  isSubmitting: boolean;
  /** 금액을 고치면 불립니다. */
  onEdit: () => void;
  onSubmit: (budget: number) => void;
  onClose: () => void;
};

/** 예산 수정 하단 창. 열 때만 렌더링합니다. */
export function BudgetSheet({
  budget,
  spent,
  errorMessage = null,
  isSubmitting,
  onEdit,
  onSubmit,
  onClose,
}: BudgetSheetProps) {
  const [value, setValue] = useState(budget);
  const remaining = value - spent;
  const percent = value > 0 ? Math.round((spent / value) * 100) : 0;
  const progress = `${Math.min(percent, 100)}%` as const;

  const handleChange = (next: number) => {
    setValue(Math.min(next, MAX_AMOUNT));
    onEdit();
  };

  return (
    <FormSheet
      title="예산 수정"
      submitTitle="수정하기"
      canSubmit={!isSubmitting}
      onSubmit={() => onSubmit(value)}
      onClose={onClose}
    >
      <View style={styles.field}>
        <AppText style={styles.label}>내 예산</AppText>
        <AmountInput
          accessibilityLabel="내 예산"
          value={value}
          isDisabled={isSubmitting}
          onChange={handleChange}
        />
      </View>

      <View style={styles.steps}>
        {ADD_STEPS.map(step => (
          <PressableScale
            key={step.label}
            accessibilityRole="button"
            disabled={isSubmitting}
            containerStyle={styles.stepArea}
            style={[styles.step, isSubmitting && styles.stepDisabled]}
            onPress={() => handleChange(value + step.value)}
          >
            <AppText style={styles.stepLabel}>{step.label}</AppText>
          </PressableScale>
        ))}
      </View>

      <View style={styles.summary}>
        <View style={styles.summaryRow}>
          <AppText style={styles.summaryLabel}>내가 쓴 돈</AppText>
          <AppText style={styles.summaryValue}>{formatWon(spent)}</AppText>
        </View>
        <View style={styles.summaryRow}>
          <AppText style={styles.summaryLabel}>남는 금액</AppText>
          <AppText style={styles.summaryValue}>{formatWon(remaining)}</AppText>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: progress }]} />
        </View>
        <AppText style={styles.percent}>예산의 {percent}% 사용</AppText>
      </View>
      {errorMessage !== null && (
        <AppText accessibilityRole="alert" style={styles.error}>
          {errorMessage}
        </AppText>
      )}
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.sm },
  label: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  steps: { flexDirection: 'row', gap: Spacing.sm },
  stepArea: { flex: 1 },
  step: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radius.sm,
  },
  stepDisabled: { opacity: 0.6 },
  stepLabel: {
    fontSize: FontSize.body,
    fontWeight: '700',
    color: Colors.black,
  },
  summary: {
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.background,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryLabel: { fontSize: FontSize.body, color: Colors.textSecondary },
  summaryValue: {
    fontSize: FontSize.body,
    fontWeight: '700',
    color: Colors.black,
  },
  track: {
    height: 10,
    borderRadius: Radius.lg,
    backgroundColor: Colors.stroke,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.lg,
    backgroundColor: Colors.progress,
  },
  error: { fontSize: FontSize.body, color: Colors.errorText },
  percent: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    textAlign: 'right',
  },
});
