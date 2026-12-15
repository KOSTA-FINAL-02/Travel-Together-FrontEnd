import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { BudgetSheet } from '@/components/expense/budget-sheet';
import { DayChips, type DayChipOption } from '@/components/expense/day-chips';
import { ExpenseGroup } from '@/components/expense/expense-group';
import { formatWon } from '@/components/expense/format-won';
import { SpentSummaryCard } from '@/components/expense/spent-summary-card';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useCourses } from '@/hooks/use-course';
import { useExpenses, useUpdateBudget } from '@/hooks/use-expense';

const ALL_KEY = 'ALL';

export default function ExpensesScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const id = Number(tripId);
  const insets = useSafeAreaInsets();
  const { data, isPending, isError, refetch } = useExpenses(id);
  const coursesQuery = useCourses(id);
  const courses = coursesQuery.data ?? [];
  const updateBudget = useUpdateBudget(id);
  const [selectedKey, setSelectedKey] = useState(ALL_KEY);
  const [isBudgetOpen, setIsBudgetOpen] = useState(false);
  const [budgetError, setBudgetError] = useState<string | null>(null);

  const options: DayChipOption[] = [
    { key: ALL_KEY, label: '전체' },
    ...courses.map(course => ({
      key: String(course.day),
      label: `${course.day}일차`,
      subLabel: course.date?.slice(5).replace('-', '.'),
    })),
  ];

  if (isPending) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.main} />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.center}>
        <AppText style={styles.message}>지출을 불러오지 못했어요.</AppText>
        <Button
          title="다시 시도"
          variant="secondary"
          onPress={() => refetch()}
        />
      </View>
    );
  }

  const { expenses, per_person_budget: perPersonBudget, member_count } = data;
  const spent = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const totalBudget = perPersonBudget * member_count;
  const progress = totalBudget > 0 ? spent / totalBudget : 0;

  // 일차 순, 기타(null)는 맨 뒤
  const days = [...new Set(expenses.map(expense => expense.day))].sort(
    (a, b) => (a ?? Infinity) - (b ?? Infinity),
  );
  const groups = days
    .filter(day => selectedKey === ALL_KEY || String(day) === selectedKey)
    .map(day => ({
      day,
      expenses: expenses.filter(expense => expense.day === day),
    }));

  const handleSubmitBudget = (value: number) => {
    setBudgetError(null);
    updateBudget.mutate(value, {
      onSuccess: () => setIsBudgetOpen(false),
      // 시트를 열어 둔 채로 시트 안에 안내해(웹에서도 보입니다), 입력한 값으로 다시 시도할 수 있습니다.
      onError: error =>
        setBudgetError(`예산을 수정하지 못했어요. ${error.message}`),
    });
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={groups}
        keyExtractor={group => String(group.day)}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 96 },
        ]}
        ListHeaderComponent={
          <View style={styles.header}>
            <DayChips
              options={options}
              selectedKey={selectedKey}
              onSelect={setSelectedKey}
            />
            {coursesQuery.isError && coursesQuery.data === undefined && (
              <View style={styles.notice}>
                <AppText style={styles.noticeText}>
                  일정을 불러오지 못해 일차별로 볼 수 없어요.
                </AppText>
                <Button
                  title="일정 다시 시도"
                  variant="secondary"
                  onPress={() => coursesQuery.refetch()}
                />
              </View>
            )}
            <View style={styles.headerCard}>
              <SpentSummaryCard
                title="지금까지 쓴 돈"
                amount={spent}
                progress={progress}
              >
                <View style={styles.captionRow}>
                  <AppText style={styles.caption}>
                    예산 {formatWon(totalBudget)} 중{' '}
                    {Math.round(progress * 100)}%
                  </AppText>
                  <AppText style={styles.caption}>
                    예산 {formatWon(perPersonBudget)}
                  </AppText>
                </View>
                <View style={styles.actions}>
                  <View style={styles.action}>
                    <Button
                      title="수정하기"
                      variant="outline"
                      size="lg"
                      onPress={() => setIsBudgetOpen(true)}
                    />
                  </View>
                  <View style={styles.action}>
                    <Link
                      href={{
                        pathname: '/trips/[tripId]/expenses/settle',
                        params: { tripId },
                      }}
                      asChild
                    >
                      <Button title="정산하기" variant="navy" size="lg" />
                    </Link>
                  </View>
                </View>
              </SpentSummaryCard>
            </View>
          </View>
        }
        ListEmptyComponent={
          <AppText style={styles.message}>아직 등록한 지출이 없어요.</AppText>
        }
        renderItem={({ item }) => (
          <ExpenseGroup day={item.day} expenses={item.expenses} />
        )}
      />
      <View style={[styles.fab, { bottom: insets.bottom + Spacing.md }]}>
        <Link
          href={{
            pathname: '/trips/[tripId]/expenses/new',
            params: { tripId },
          }}
          asChild
        >
          <Button title="지출 등록" size="lg" />
        </Link>
      </View>
      {isBudgetOpen && (
        <BudgetSheet
          perPersonBudget={perPersonBudget}
          memberCount={member_count}
          spent={spent}
          errorMessage={budgetError}
          onSubmit={handleSubmitBudget}
          onClose={() => {
            setIsBudgetOpen(false);
            setBudgetError(null);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.background,
  },
  // 칩은 목록과 함께 스크롤되도록 머리말 안에 둡니다. 칩의 좌우 여백이 따로 있어 상쇄합니다.
  header: { gap: Spacing.sm, marginHorizontal: -Spacing.md },
  headerCard: { paddingHorizontal: Spacing.md },
  notice: { gap: Spacing.sm, paddingHorizontal: Spacing.md },
  noticeText: { fontSize: FontSize.body, color: Colors.errorText },
  content: {
    gap: Spacing.lg,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  message: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  captionRow: { flexDirection: 'row', justifyContent: 'space-between' },
  caption: {
    fontSize: FontSize.body,
    fontWeight: '700',
    color: Colors.surface,
  },
  actions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
  action: { flex: 1 },
  fab: { position: 'absolute', right: Spacing.md },
});
