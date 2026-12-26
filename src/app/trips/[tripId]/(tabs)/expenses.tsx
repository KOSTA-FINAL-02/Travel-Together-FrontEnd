import { Link, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { BudgetSheet } from '@/components/expense/budget-sheet';
import { DayChips, type DayChipOption } from '@/components/expense/day-chips';
import { ExpenseGroup } from '@/components/expense/expense-group';
import { ExpenseSkeleton } from '@/components/expense/expense-skeleton';
import { formatWon } from '@/components/expense/format-won';
import { InvalidTripNotice } from '@/components/expense/invalid-trip-notice';
import { SpentSummaryCard } from '@/components/expense/spent-summary-card';
import { TripAccessRefusedNotice } from '@/components/expense/trip-access-refused-notice';
import { useCountUp } from '@/components/expense/use-count-up';
import { FadeInView } from '@/components/fade-in-view';
import { getCategoryLabel } from '@/constants/category';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useCourses } from '@/hooks/use-course';
import {
  useExpenses,
  useExpenseSummary,
  useRefreshExpenseOnFocus,
  useUpdateBudget,
} from '@/hooks/use-expense';
import { useReadNotificationsOnFocus } from '@/hooks/use-notification';
import { isTripAccessRefused, isTripNotFound } from '@/hooks/use-trip';

const ALL_KEY = 'ALL';
/** 목록 끝이 '지출 등록' 버튼에 가리지 않게 비워 두는 높이 */
const FAB_CLEARANCE = 96;
/** 불러오는 동안 요약 카드 자리의 높이 */
const SUMMARY_HEIGHT = 208;

export default function ExpensesScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const id = Number(tripId);
  const insets = useSafeAreaInsets();
  const expensesQuery = useExpenses(id);
  const summaryQuery = useExpenseSummary(id);
  const coursesQuery = useCourses(id);
  const courses = coursesQuery.data ?? [];
  const updateBudget = useUpdateBudget(id);
  // 자리를 보여 준 뒤에만 내용이 서서히 나타납니다.
  const [wasLoading] = useState(
    expensesQuery.isPending || summaryQuery.isPending || coursesQuery.isPending,
  );
  const [selectedKey, setSelectedKey] = useState(ALL_KEY);
  const [isBudgetOpen, setIsBudgetOpen] = useState(false);
  const [budgetError, setBudgetError] = useState<string | null>(null);
  const [focusCount, setFocusCount] = useState(0);
  useRefreshExpenseOnFocus(id);
  useReadNotificationsOnFocus(id, 'EXPENSE_CREATED');

  // 지출 페이지에 들어올 때마다 숫자와 막대 그래프 모션을 다시 재생합니다.
  useFocusEffect(
    useCallback(() => {
      setFocusCount(count => count + 1);
    }, []),
  );

  const animatedUsageRate = useCountUp(
    summaryQuery.data?.usage_rate ?? 0,
    focusCount,
  );

  const queryErrors = [
    expensesQuery.error,
    summaryQuery.error,
    coursesQuery.error,
  ];
  const isAccessRefused = queryErrors.some(isTripAccessRefused);

  const options: DayChipOption[] = [
    { key: ALL_KEY, label: '전체' },
    ...courses.map(course => ({
      key: String(course.day),
      label: `${course.day}일차`,
      subLabel: course.date?.slice(5).replace('-', '.'),
    })),
  ];

  // 일정이 줄어 고른 일차가 없어졌으면 전체를 보여 줍니다.
  const activeKey = options.some(option => option.key === selectedKey)
    ? selectedKey
    : ALL_KEY;
  const refetchExpenses = () => {
    expensesQuery.refetch();
    summaryQuery.refetch();
    if (coursesQuery.isError) coursesQuery.refetch();
  };

  if (!Number.isInteger(id) || id <= 0) return <InvalidTripNotice />;

  // 지출의 일차는 장소와 날짜를 일정과 맞춰 정하므로, 일정도 받은 뒤에 목록을 그립니다.
  if (
    expensesQuery.isPending ||
    summaryQuery.isPending ||
    coursesQuery.isPending
  ) {
    return <ExpenseSkeleton summaryHeight={SUMMARY_HEIGHT} hasChips />;
  }

  // 이 여행을 더 볼 수 없다는 응답(나갔거나 강퇴됨 40300, 삭제됨 40403)이면
  // 받아 둔 지출·합계도 숨기고 접근 거절 안내를 보여 줍니다.
  if (isAccessRefused) {
    return (
      <TripAccessRefusedNotice
        tripId={tripId}
        isDeleted={queryErrors.some(isTripNotFound)}
      />
    );
  }

  // 받아 둔 값이 있으면 다시 받기에 실패해도 화면은 두고 머리말에서만 알립니다.
  if (expensesQuery.data === undefined || summaryQuery.data === undefined) {
    return (
      <View style={styles.center}>
        <AppText style={styles.message}>지출을 불러오지 못했어요.</AppText>
        <Button
          title="다시 시도"
          variant="secondary"
          onPress={refetchExpenses}
        />
      </View>
    );
  }

  const {
    spent_amount: spent,
    budget,
    usage_rate: usageRate,
  } = summaryQuery.data;

  const dayByDate = new Map(courses.map(course => [course.date, course.day]));
  const infoByCoursePlace = new Map(
    courses.flatMap(course =>
      course.places.map(
        ({ course_place_id: coursePlaceId, place }) =>
          [
            coursePlaceId,
            {
              day: course.day,
              categoryLabel: getCategoryLabel(place.category_name),
            },
          ] as const,
      ),
    ),
  );
  // 코스 장소에 연결된 지출은 그 장소의 일차에 둡니다. 여행 날짜를 정하기 전에
  // 등록한 지출은 날짜가 없어 날짜로는 일차를 알 수 없기 때문입니다.
  // 연결된 장소도, 날짜가 맞는 일차도 없으면 기타(null)
  const expenses = expensesQuery.data.map(expense => {
    const placeInfo =
      expense.course_place_id === null
        ? undefined
        : infoByCoursePlace.get(expense.course_place_id);
    // 날짜를 정하지 않은 일차도 null 이라, 날짜 없는 지출과 맞춰지지 않게 합니다.
    const dayOfDate =
      expense.date === null ? undefined : dayByDate.get(expense.date);
    return {
      expense: { ...expense, categoryLabel: placeInfo?.categoryLabel ?? null },
      day: placeInfo?.day ?? dayOfDate ?? null,
    };
  });
  // 일차 순, 기타는 맨 뒤
  const days = [...new Set(expenses.map(item => item.day))].sort(
    (first, second) => (first ?? Infinity) - (second ?? Infinity),
  );
  // 일정을 받지 못하면 일차를 알 수 없어 한 묶음으로 보여 줍니다.
  const noDayLabel = coursesQuery.data === undefined ? '전체' : '기타';
  const groups = days
    .filter(day => activeKey === ALL_KEY || String(day) === activeKey)
    .map(day => ({
      key: String(day),
      // 기타에는 여러 날짜가 섞이므로 지출마다 날짜를 보여 줍니다.
      hasMixedDates: day === null,
      label: day === null ? noDayLabel : `${day}일차`,
      expenses: expenses
        .filter(item => item.day === day)
        .map(item => item.expense),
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
    <FadeInView isAnimated={wasLoading} style={styles.screen}>
      {/* 저장 중에 시트를 닫았으면 스크롤 위치와 상관없이 실패 안내를 볼 수 있게 상단에 고정합니다. */}
      {!isBudgetOpen && budgetError !== null && (
        <View style={styles.budgetErrorBanner}>
          <AppText accessibilityRole="alert" style={styles.noticeText}>
            {budgetError}
          </AppText>
        </View>
      )}
      <FlatList
        data={groups}
        keyExtractor={group => group.key}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + FAB_CLEARANCE },
        ]}
        ListHeaderComponent={
          <View style={styles.header}>
            <DayChips
              options={options}
              selectedKey={activeKey}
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
            {(expensesQuery.isError || summaryQuery.isError) && (
              <View style={styles.notice}>
                <AppText style={styles.noticeText}>
                  최신 지출을 불러오지 못했어요.
                </AppText>
                <Button
                  title="지출 다시 시도"
                  variant="secondary"
                  onPress={refetchExpenses}
                />
              </View>
            )}
            <View style={styles.headerCard}>
              <SpentSummaryCard
                title="내가 쓴 돈"
                amount={spent}
                progress={usageRate / 100}
                animationTrigger={focusCount}
              >
                <AppText style={styles.caption}>
                  내 예산 {formatWon(budget)} 중 {animatedUsageRate}%
                </AppText>
                <View style={styles.actions}>
                  <View style={styles.action}>
                    <Button
                      title="예산 수정"
                      variant="outline"
                      size="lg"
                      // 저장 중에 닫고 다시 열면 앞선 저장의 결과가 새 시트를 닫으므로 끝날 때까지 막습니다.
                      disabled={updateBudget.isPending}
                      onPress={() => {
                        // 저장 중에 닫은 뒤 실패한 안내는 화면에서 이미 봤으므로 지웁니다.
                        setBudgetError(null);
                        setIsBudgetOpen(true);
                      }}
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
                      <Button title="정산" variant="navy" size="lg" />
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
          <ExpenseGroup
            label={item.label}
            expenses={item.expenses}
            isDateVisible={item.hasMixedDates}
          />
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
          budget={budget}
          spent={spent}
          errorMessage={budgetError}
          isSubmitting={updateBudget.isPending}
          onEdit={() => setBudgetError(null)}
          onSubmit={handleSubmitBudget}
          onClose={() => {
            setIsBudgetOpen(false);
            setBudgetError(null);
          }}
        />
      )}
    </FadeInView>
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
  budgetErrorBanner: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
  },
  noticeText: { fontSize: FontSize.body, color: Colors.errorText },
  content: {
    gap: Spacing.lg,
    // 일차 칩의 그림자 여유(xs)를 더해 상단 탭과 8 떨어집니다.
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  message: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  caption: {
    fontSize: FontSize.body,
    fontWeight: '700',
    color: Colors.surface,
  },
  actions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
  action: { flex: 1 },
  fab: { position: 'absolute', right: Spacing.md },
});
