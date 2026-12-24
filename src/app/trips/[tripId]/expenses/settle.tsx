import { Link, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { ExpenseSkeleton } from '@/components/expense/expense-skeleton';
import { InvalidTripNotice } from '@/components/expense/invalid-trip-notice';
import { isAccountMissing } from '@/components/expense/is-account-missing';
import { SettlementSection } from '@/components/expense/settlement-section';
import { SettlementSummaryCard } from '@/components/expense/settlement-summary-card';
import { sumItems } from '@/components/expense/sum-items';
import { TripAccessRefusedNotice } from '@/components/expense/trip-access-refused-notice';
import { FadeInView } from '@/components/fade-in-view';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useSettlements, useUpdateSettlement } from '@/hooks/use-expense';
import { useMember } from '@/hooks/use-member';
import { useReadNotificationsOnFocus } from '@/hooks/use-notification';
import { isTripAccessRefused, isTripNotFound } from '@/hooks/use-trip';
import type { SettlementDirection } from '@/types/expense';

/** 불러오는 동안 요약 카드 자리의 높이 */
const SUMMARY_HEIGHT = 224;

export default function SettleScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const id = Number(tripId);
  const { data, isPending, isError, error, isFetching, refetch } =
    useSettlements(id);
  // 자리를 보여 준 뒤에만 내용이 서서히 나타납니다.
  const [wasLoading] = useState(isPending);
  const updateSettlement = useUpdateSettlement(id);
  const isAccessRefused = isTripAccessRefused(error);
  useReadNotificationsOnFocus(id, 'SETTLEMENT_COMPLETED');
  // 웹에서는 Alert 가 보이지 않아 화면에 표시합니다.
  const [actionError, setActionError] = useState<string | null>(null);
  // 구성원별로 요청 대기 상태를 추적해 다른 카드의 완료·되돌리기 요청을 막지 않습니다.
  const [pendingMemberIds, setPendingMemberIds] = useState<number[]>([]);
  const [focusCount, setFocusCount] = useState(0);
  // 내 정보를 받기 전이거나 받지 못하면 안내하지 않고 정산 내역은 그대로 보여 줍니다.
  const { data: member } = useMember();
  const needsAccount = member !== undefined && isAccountMissing(member);

  // 정산하기 페이지에 들어올 때마다 숫자와 막대 그래프 모션을 다시 재생합니다.
  // 계좌 등록 화면에서 돌아올 때는 이 화면이 새로 열리지 않으므로 내역도 다시 받습니다.
  useFocusEffect(
    useCallback(() => {
      setFocusCount(count => count + 1);
      // 처음 열 때 이미 보낸 요청이 있으면 그 요청을 그대로 씁니다.
      if (Number.isInteger(id) && id > 0) refetch({ cancelRefetch: false });
    }, [id, refetch]),
  );

  const settlements = data ?? [];

  /** 방향별 금액과 건수의 합. 화면의 줄과 같은 기준으로 상대마다 한 건으로 셉니다. */
  const sumDirection = (direction: SettlementDirection) => {
    const sums = settlements
      .map(settlement => sumItems(settlement, direction))
      .filter(sum => sum.totalAmount > 0);
    return {
      openAmount: sums.reduce((total, sum) => total + sum.openAmount, 0),
      totalAmount: sums.reduce((total, sum) => total + sum.totalAmount, 0),
      count: sums.length,
      doneCount: sums.filter(sum => sum.openAmount === 0).length,
    };
  };

  const sendSummary = sumDirection('SEND');
  const receiveSummary = sumDirection('RECEIVE');
  const hasSettlements = sendSummary.count > 0 || receiveSummary.count > 0;

  if (!Number.isInteger(id) || id <= 0) return <InvalidTripNotice />;

  if (isPending) {
    return <ExpenseSkeleton summaryHeight={SUMMARY_HEIGHT} />;
  }

  // 이 여행을 더 볼 수 없다는 응답(나갔거나 강퇴됨 40300, 삭제됨 40403)이면
  // 받아 둔 구성원 이름과 금액을 숨기고 접근 거절 안내를 보여 줍니다.
  if (isAccessRefused) {
    return (
      <TripAccessRefusedNotice
        tripId={tripId}
        isDeleted={isTripNotFound(error)}
      />
    );
  }

  // 받아 둔 값이 있으면 다시 받기에 실패해도 목록은 두고, 완료 처리와 계좌 표시는 막습니다.
  if (data === undefined) {
    return (
      <View style={styles.center}>
        <AppText style={styles.message}>정산 내역을 불러오지 못했어요.</AppText>
        <Button
          title="다시 시도"
          variant="secondary"
          disabled={isFetching}
          onPress={() => refetch()}
        />
      </View>
    );
  }

  const handleToggleDone = async (memberId: number, completed: boolean) => {
    if (isFetching || isError || pendingMemberIds.includes(memberId)) return;
    setActionError(null);
    setPendingMemberIds(current => [...current, memberId]);
    try {
      // 연속 호출 시 mutate 의 호출별 콜백이 누락될 수 있어, mutateAsync 와 try/catch/finally 로
      // 각 구성원의 재조회 완료까지 대기 상태를 보장합니다.
      await updateSettlement.mutateAsync({ memberId, completed });
    } catch (error) {
      // 나간 구성원과의 되돌리기처럼 서버가 거절한 이유를 그대로 보여 줍니다.
      const message = error instanceof Error ? error.message : '';
      setActionError(`정산 상태를 바꾸지 못했어요. ${message}`.trim());
    } finally {
      setPendingMemberIds(current => current.filter(item => item !== memberId));
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <FadeInView isAnimated={wasLoading} style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content}>
          <SettlementSummaryCard
            send={sendSummary}
            receive={receiveSummary}
            animationTrigger={focusCount}
          />
          {isError && (
            <View style={styles.notice}>
              <AppText style={styles.error}>
                최신 정산 내역을 불러오지 못했어요.
              </AppText>
              <Button
                title="다시 시도"
                variant="secondary"
                disabled={isFetching}
                onPress={() => refetch()}
              />
            </View>
          )}
          {actionError !== null && (
            <AppText accessibilityRole="alert" style={styles.error}>
              {actionError}
            </AppText>
          )}
          {needsAccount && (
            <View style={styles.notice}>
              <AppText style={styles.hint}>계좌번호를 등록해 주세요</AppText>
              <Link
                href={{
                  pathname: '/profile/edit',
                  params: { returnTripId: tripId },
                }}
                asChild
              >
                <Button title="계좌 등록하기" variant="secondary" />
              </Link>
            </View>
          )}
          {!hasSettlements ? (
            <AppText style={styles.message}>정산할 내역이 없어요.</AppText>
          ) : (
            <>
              <SettlementSection
                title="보낼 돈"
                direction="SEND"
                settlements={settlements}
                // 최신 SEND 내역을 재조회하는 동안에는 송금 동작을 막습니다. (흐려짐은 KakaoPayButton 에서 분리)
                isDisabled={isFetching || isError}
                isStale={isError}
                // 나간 상대는 받을 돈을 완료하면 보낼 돈도 함께 완료되므로, 요청 중에는 송금도 막습니다.
                pendingMemberIds={pendingMemberIds}
                onToggleDone={handleToggleDone}
              />
              <SettlementSection
                title="받을 돈"
                direction="RECEIVE"
                settlements={settlements}
                isDisabled={isFetching || isError}
                isStale={isError}
                pendingMemberIds={pendingMemberIds}
                onToggleDone={handleToggleDone}
              />
            </>
          )}
        </ScrollView>
      </FadeInView>
    </SafeAreaView>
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
  content: { gap: Spacing.md, padding: Spacing.md },
  notice: { gap: Spacing.sm },
  error: { fontSize: FontSize.body, color: Colors.errorText },
  hint: { fontSize: FontSize.body, fontWeight: '600', color: Colors.black },
  message: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
