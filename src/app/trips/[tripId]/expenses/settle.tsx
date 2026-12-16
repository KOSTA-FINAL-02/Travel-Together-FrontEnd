import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { SettlementItem } from '@/components/expense/settlement-item';
import { SpentSummaryCard } from '@/components/expense/spent-summary-card';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { useSettlements, useUpdateSettlement } from '@/hooks/use-expense';
import type { Settlement } from '@/types/expense';

export default function SettleScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const id = Number(tripId);
  const { data, isPending, isError, refetch } = useSettlements(id);
  const updateSettlement = useUpdateSettlement(id);
  // 웹에서는 Alert 가 보이지 않아 화면에 표시합니다.
  const [actionError, setActionError] = useState<string | null>(null);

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
        <AppText style={styles.message}>정산 내역을 불러오지 못했어요.</AppText>
        <Button
          title="다시 시도"
          variant="secondary"
          onPress={() => refetch()}
        />
      </View>
    );
  }

  const total = data.reduce((sum, item) => sum + item.amount, 0);
  const doneCount = data.filter(item => item.is_done).length;

  const handleSend = (settlement: Settlement) => {
    if (settlement.kakao_pay_url === null) {
      setActionError('송금 링크가 아직 없어요.');
      return;
    }
    setActionError(null);
    Linking.openURL(settlement.kakao_pay_url).catch(() =>
      setActionError('카카오페이를 열지 못했어요.'),
    );
  };

  // mutate 의 콜백은 마지막 호출에만 불리므로, 연속 요청마다 실패를 받도록 mutateAsync 를 씁니다.
  const handleToggleDone = (settlementId: number, isDone: boolean) => {
    setActionError(null);
    updateSettlement
      .mutateAsync({ settlementId, isDone })
      .catch((error: Error) =>
        setActionError(`정산 상태를 바꾸지 못했어요. ${error.message}`),
      );
  };

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <SpentSummaryCard
          title="총 결제 금액"
          amount={total}
          progress={data.length > 0 ? doneCount / data.length : 0}
        >
          <AppText style={styles.progressText}>
            {data.length}건 중 {doneCount}건 완료
          </AppText>
        </SpentSummaryCard>
        {actionError !== null && (
          <AppText accessibilityRole="alert" style={styles.error}>
            {actionError}
          </AppText>
        )}
        <AppText style={styles.hint}>계좌번호를 등록해주세요</AppText>
        <View style={styles.card}>
          <AppText style={styles.cardTitle}>정산</AppText>
          {data.length === 0 ? (
            <AppText style={styles.message}>정산할 내역이 없어요.</AppText>
          ) : (
            data.map(settlement => (
              <SettlementItem
                key={settlement.settlement_id}
                settlement={settlement}
                onSend={() => handleSend(settlement)}
                onToggleDone={isDone =>
                  handleToggleDone(settlement.settlement_id, isDone)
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
