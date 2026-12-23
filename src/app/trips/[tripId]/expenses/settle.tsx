import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { formatWon } from '@/components/expense/format-won';
import { InvalidTripNotice } from '@/components/expense/invalid-trip-notice';
import { SettlementItem } from '@/components/expense/settlement-item';
import { SpentSummaryCard } from '@/components/expense/spent-summary-card';
import { useCountUp } from '@/components/expense/use-count-up';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { useSettlements, useUpdateSettlement } from '@/hooks/use-expense';
import { useMember } from '@/hooks/use-member';
import {
  isTripAccessRefused,
  isTripNotFound,
  useClearTripCache,
} from '@/hooks/use-trip';
import type { SettlementDirection } from '@/types/expense';

export default function SettleScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const id = Number(tripId);
  const { data, isPending, isError, error, isFetching, refetch } =
    useSettlements(id);
  const updateSettlement = useUpdateSettlement(id);
  const clearTripCache = useClearTripCache(tripId);
  const isAccessRefused = isTripAccessRefused(error);

  // 접근이 거절된 여행은 화면을 벗어나는 즉시 지출·정산·여행 캐시를 폐기합니다.
  useEffect(() => {
    if (isAccessRefused) clearTripCache();
  }, [isAccessRefused, clearTripCache]);
  // 웹에서는 Alert 가 보이지 않아 화면에 표시합니다.
  const [actionError, setActionError] = useState<string | null>(null);
  const [focusCount, setFocusCount] = useState(0);
  // 내 정보를 받기 전이거나 받지 못하면 안내하지 않고 정산 내역은 그대로 보여 줍니다.
  const { data: member } = useMember();
  const needsAccount = member?.account_num === null;

  // 정산하기 페이지에 들어올 때마다 숫자와 막대 그래프 모션을 다시 재생합니다.
  useFocusEffect(
    useCallback(() => {
      setFocusCount(count => count + 1);
    }, []),
  );

  /**
   * 상계된 순액(settlement.amount)이 아니라 각 정산 항목(items)을 기준으로
   * 아직 완료하지 않은 받을 금액과 보낼 금액을 따로 합산합니다.
   */
  const sumOpen = (direction: SettlementDirection) =>
    (data ?? []).reduce((total, settlement) => {
      if (settlement.items.length > 0) {
        return (
          total +
          settlement.items
            .filter(
              item => item.ended_at === null && item.direction === direction,
            )
            .reduce((sum, item) => sum + item.amount, 0)
        );
      }
      if (!settlement.completed && settlement.direction === direction) {
        return total + settlement.amount;
      }
      return total;
    }, 0);
  const sendSettlements = (data ?? []).filter(
    item => item.direction === 'SEND',
  );
  const receiveAmount = sumOpen('RECEIVE');
  const sendAmount = sumOpen('SEND');
  const doneCount = sendSettlements.filter(item => item.completed).length;

  const animatedSendAmount = useCountUp(sendAmount, focusCount);
  const animatedDoneCount = useCountUp(doneCount, focusCount);

  if (!Number.isInteger(id)) return <InvalidTripNotice />;

  if (isPending) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.main} />
      </View>
    );
  }

  // 이 여행을 더 볼 수 없다는 응답(나갔거나 강퇴됨 40300, 삭제됨 40403)이면
  // 받아 둔 구성원 이름과 금액을 숨기고 접근 거절 안내를 보여 줍니다.
  if (isAccessRefused) {
    return (
      <View style={styles.center}>
        <AppText style={styles.message}>
          {isTripNotFound(error)
            ? '삭제된 여행이에요.'
            : '여행에서 나갔거나 강퇴되었어요.'}
        </AppText>
        <Button
          title="홈으로"
          variant="secondary"
          onPress={() => {
            router.dismissTo('/');
            clearTripCache();
          }}
        />
      </View>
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

  const handleToggleDone = (memberId: number, completed: boolean) => {
    setActionError(null);
    updateSettlement.mutate(
      { memberId, completed },
      // 나간 구성원과의 되돌리기처럼 서버가 거절한 이유를 그대로 보여 줍니다.
      {
        onError: error =>
          setActionError(`정산 상태를 바꾸지 못했어요. ${error.message}`),
      },
    );
  };

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <SpentSummaryCard
          title="받을 금액"
          amount={receiveAmount}
          progress={
            sendSettlements.length > 0 ? doneCount / sendSettlements.length : 0
          }
          animationTrigger={focusCount}
        >
          <AppText style={styles.sendText}>
            보낼 금액 {formatWon(animatedSendAmount)}
          </AppText>
          <AppText style={styles.progressText}>
            {sendSettlements.length}건 중 {animatedDoneCount}건 완료
          </AppText>
        </SpentSummaryCard>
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
          <AppText style={styles.hint}>계좌번호를 등록해주세요</AppText>
        )}
        <View style={styles.card}>
          <AppText style={styles.cardTitle}>정산</AppText>
          {sendSettlements.length === 0 ? (
            <AppText style={styles.message}>정산할 내역이 없어요.</AppText>
          ) : (
            sendSettlements.map(settlement => (
              <SettlementItem
                key={settlement.member_id}
                settlement={settlement}
                // 옛 금액을 보고 누르거나 두 번 누르지 않게 막습니다.
                isDisabled={isFetching || isError || updateSettlement.isPending}
                isStale={isError}
                onToggleDone={completed =>
                  handleToggleDone(settlement.member_id, completed)
                }
              />
            ))
          )}
        </View>
      </ScrollView>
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
  content: { gap: Spacing.lg, padding: Spacing.md },
  progressText: {
    fontSize: FontSize.body,
    fontWeight: '700',
    color: Colors.surface,
    textAlign: 'right',
  },
  sendText: {
    fontSize: FontSize.title,
    fontWeight: '700',
    color: Colors.surface,
  },
  notice: { gap: Spacing.sm },
  error: { fontSize: FontSize.body, color: Colors.errorText },
  hint: { fontSize: FontSize.body, fontWeight: '600', color: Colors.black },
  card: {
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
  },
  cardTitle: {
    fontSize: FontSize.title,
    fontWeight: '700',
    color: Colors.black,
  },
  message: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
