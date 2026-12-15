import { Pressable, StyleSheet, View } from 'react-native';
import { useState } from 'react';

import { AppText } from '@/components/app-text';
import { AmountInput } from '@/components/expense/amount-input';
import { formatWon } from '@/components/expense/format-won';
import { FormSheet } from '@/components/form-sheet';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

const ADD_STEPS = [
  { label: '+ 1만', value: 10000 },
  { label: '+ 5만', value: 50000 },
  { label: '+ 10만', value: 100000 },
] as const;

type BudgetSheetProps = {
  perPersonBudget: number;
  memberCount: number;
  spent: number;
  /** 저장에 실패했을 때 시트 안에 보여 줄 안내 */
  errorMessage?: string | null;
  onSubmit: (perPersonBudget: number) => void;
  onClose: () => void;
};

/** 예산 수정 하단 창. 열 때만 렌더링합니다. */
export function BudgetSheet({
  perPersonBudget,
  memberCount,
  spent,
  errorMessage = null,
  onSubmit,
  onClose,
}: BudgetSheetProps) {
  const [value, setValue] = useState(perPersonBudget);
  const total = value * memberCount;
  const remaining = total - spent;
  const percent = total > 0 ? Math.round((spent / total) * 100) : 0;
  const progress = `${Math.min(percent, 100)}%` as const;

  return (
    <FormSheet
      title="예산 수정"
      submitTitle="수정하기"
      canSubmit={value > 0}
      onSubmit={() => onSubmit(value)}
      onClose={onClose}
    >
      <View style={styles.field}>
        <AppText style={styles.label}>1인당 예산</AppText>
        <AmountInput
          accessibilityLabel="1인당 예산"
          value={value}
          onChange={setValue}
        />
      </View>

      <View style={styles.totalBox}>
        <AppText style={styles.totalLabel}>{memberCount}명 총 예산</AppText>
        <AppText style={styles.totalValue}>{formatWon(total)}</AppText>
      </View>

      <View style={styles.steps}>
        {ADD_STEPS.map(step => (
          <Pressable
            key={step.label}
            accessibilityRole="button"
            style={styles.step}
            onPress={() => setValue(current => current + step.value)}
          >
            <AppText style={styles.stepLabel}>{step.label}</AppText>
          </Pressable>
        ))}
      </View>

      <View style={styles.summary}>
        <View style={styles.summaryRow}>
          <AppText style={styles.summaryLabel}>지금까지 쓴 돈</AppText>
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
  totalBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.lightBlue,
  },
  totalLabel: { fontSize: FontSize.body, color: Colors.textSecondary },
  totalValue: {
    fontSize: FontSize.title,
    fontWeight: '700',
    color: Colors.navy,
  },
  steps: { flexDirection: 'row', gap: Spacing.sm },
  step: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radius.sm,
  },
  stepLabel: {
    fontSize: FontSize.body,
    fontWeight: '700',
    color: Colors.black,
  },
  summary: {
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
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
