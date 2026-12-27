import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { formatWon } from '@/components/expense/format-won';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import type { Expense } from '@/types/expense';

type ExpenseItem = Expense & {
  /** 연결된 코스 장소의 카테고리 이름. 장소 없이 기록했으면 null */
  categoryLabel: string | null;
};

type ExpenseGroupProps = {
  /** 배지 글자. 예: 1일차, 기타 */
  label: string;
  expenses: ExpenseItem[];
  /** 지출마다 날짜를 함께 보여 줄지 */
  isDateVisible: boolean;
};

/** 일차 하나의 지출 묶음: 일차 배지, 합계, 지출 카드 */
export function ExpenseGroup({
  label,
  expenses,
  isDateVisible,
}: ExpenseGroupProps) {
  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);

  return (
    <View style={styles.group}>
      <View style={styles.header}>
        <View style={styles.badge}>
          <AppText style={styles.badgeText}>{label}</AppText>
        </View>
        <AppText style={styles.total}>총 {formatWon(total)}</AppText>
      </View>
      <View style={styles.card}>
        {expenses.map((expense, index) => (
          <View
            key={expense.expense_id}
            style={[styles.item, index > 0 && styles.divider]}
          >
            <View style={styles.itemRow}>
              <View style={styles.title}>
                <AppText style={styles.place}>
                  {expense.title ?? '지출'}
                </AppText>
                {expense.categoryLabel !== null && (
                  <AppText style={styles.category}>
                    {expense.categoryLabel}
                  </AppText>
                )}
              </View>
              <AppText style={styles.amount}>
                {formatWon(expense.amount)}
              </AppText>
            </View>
            <AppText style={styles.meta}>
              {isDateVisible &&
                expense.date !== null &&
                `${expense.date.slice(5).replace('-', '.')} · `}
              {expense.payer_nickname} 결제
              {expense.splits.length > 0 &&
                ` · ${expense.splits.length}명에게 받을 지출`}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.sm },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
    backgroundColor: Colors.main,
  },
  badgeText: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.surface,
  },
  total: { fontSize: FontSize.md, fontWeight: '700', color: Colors.black },
  card: {
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  item: { gap: Spacing.sm, paddingVertical: Spacing.md },
  divider: { borderTopWidth: 1, borderTopColor: Colors.divider },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  title: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.sm,
  },
  place: {
    flexShrink: 1,
    fontSize: FontSize.title,
    fontWeight: '700',
    color: Colors.black,
  },
  category: { fontSize: FontSize.sm, color: Colors.textSecondary },
  amount: { fontSize: FontSize.title, fontWeight: '700', color: Colors.black },
  meta: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
});
