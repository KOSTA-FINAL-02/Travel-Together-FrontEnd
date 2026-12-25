import { Animated, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { formatWon } from '@/components/expense/format-won';
import { useBarWidth } from '@/components/expense/use-bar-width';
import { useCountUp } from '@/components/expense/use-count-up';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type SettlementSummary = {
  /** 아직 정산하지 않은 금액 */
  openAmount: number;
  totalAmount: number;
  /** 정산할 상대 수 */
  count: number;
  doneCount: number;
};

type SettlementSummaryRowProps = {
  label: string;
  summary: SettlementSummary;
  animationTrigger?: number;
};

/** 정산 요약 카드 안의 한 줄: 제목, 남은 금액, 완료 건수, 진행 막대 */
function SettlementSummaryRow({
  label,
  summary,
  animationTrigger,
}: SettlementSummaryRowProps) {
  const { openAmount, totalAmount, count, doneCount } = summary;
  // 막대는 건수가 아니라 정산한 금액의 비율(0 ~ 1)입니다.
  const progress = totalAmount > 0 ? 1 - openAmount / totalAmount : 0;
  const displayAmount = useCountUp(openAmount, animationTrigger);
  const animatedWidth = useBarWidth(progress, animationTrigger);

  return (
    <View style={styles.row}>
      <AppText style={styles.label}>{label}</AppText>
      <View style={styles.amountRow}>
        <AppText style={styles.amount}>{formatWon(displayAmount)}</AppText>
        <AppText style={styles.label}>
          {count}건 중 {doneCount}건 완료
        </AppText>
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityValue={{
          min: 0,
          max: 100,
          now: Math.round(progress * 100),
        }}
        style={styles.track}
      >
        <Animated.View style={[styles.fill, { width: animatedWidth }]} />
      </View>
    </View>
  );
}

type SettlementSummaryCardProps = {
  /** 보낼 돈 */
  send: SettlementSummary;
  /** 받을 돈 */
  receive: SettlementSummary;
  /** 값이 바뀔 때마다 금액 숫자와 막대 그래프가 0부터 다시 채워집니다. */
  animationTrigger?: number;
};

/** 파란 정산 요약 카드: 보낼 돈·받을 돈의 남은 금액과 완료 건수, 진행 막대 */
export function SettlementSummaryCard({
  send,
  receive,
  animationTrigger,
}: SettlementSummaryCardProps) {
  return (
    <View style={styles.card}>
      <SettlementSummaryRow
        label="보낼 돈"
        summary={send}
        animationTrigger={animationTrigger}
      />
      <View style={styles.divider} />
      <SettlementSummaryRow
        label="받을 돈"
        summary={receive}
        animationTrigger={animationTrigger}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.card,
    borderCurve: 'continuous',
    backgroundColor: Colors.main,
  },
  row: { gap: Spacing.sm },
  // 금액이 길면 건수를 다음 줄로 내립니다.
  amountRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    columnGap: Spacing.sm,
  },
  label: { fontSize: FontSize.body, fontWeight: '600', color: Colors.surface },
  amount: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.surface },
  track: {
    height: 10,
    borderRadius: Radius.lg,
    backgroundColor: Colors.progressTrack,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.lg,
    backgroundColor: Colors.progress,
  },
  divider: { height: 1, backgroundColor: Colors.settlementDivider },
});
