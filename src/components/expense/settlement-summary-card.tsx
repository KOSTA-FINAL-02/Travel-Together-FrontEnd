import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { formatWon } from '@/components/expense/format-won';
import { useCountUp } from '@/components/expense/use-count-up';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

const BAR_DURATION_MS = 650;

type SettlementSummaryRowProps = {
  label: string;
  amount: number;
  /** 0 ~ 1 */
  progress: number;
  fillColor: string;
  animationTrigger?: number;
};

/** 정산 요약 카드 안의 한 줄: 제목, 총 금액, 진행 막대 */
function SettlementSummaryRow({
  label,
  amount,
  progress,
  fillColor,
  animationTrigger,
}: SettlementSummaryRowProps) {
  const clampedProgress = Math.min(Math.max(progress, 0), 1);
  const isAnimated = animationTrigger !== undefined;
  const displayAmount = useCountUp(amount, animationTrigger, BAR_DURATION_MS);
  const [barProgress] = useState(
    () => new Animated.Value(isAnimated ? 0 : clampedProgress),
  );
  const prevTriggerRef = useRef(animationTrigger);

  useEffect(() => {
    if (!isAnimated) {
      barProgress.setValue(clampedProgress);
      return;
    }

    const isTriggerChanged = prevTriggerRef.current !== animationTrigger;
    prevTriggerRef.current = animationTrigger;

    if (isTriggerChanged) {
      barProgress.setValue(0);
    }

    const animation = Animated.timing(barProgress, {
      toValue: clampedProgress,
      duration: BAR_DURATION_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    animation.start();

    return () => animation.stop();
  }, [barProgress, clampedProgress, animationTrigger, isAnimated]);

  const animatedWidth = barProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.row}>
      <View style={styles.header}>
        <AppText style={styles.label}>{label}</AppText>
        <AppText style={styles.amount}>{formatWon(displayAmount)}</AppText>
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityValue={{
          min: 0,
          max: 100,
          now: Math.round(clampedProgress * 100),
        }}
        style={styles.track}
      >
        <Animated.View
          style={[
            styles.fill,
            { backgroundColor: fillColor, width: animatedWidth },
          ]}
        />
      </View>
    </View>
  );
}

type SettlementSummaryCardProps = {
  /** 정산하기(보낼 돈) 총 금액 */
  sendAmount: number;
  /** 정산하기 완료 비율 (0 ~ 1) */
  sendProgress: number;
  /** 정산받기(받을 돈) 총 금액 */
  receiveAmount: number;
  /** 정산받기 완료 비율 (0 ~ 1) */
  receiveProgress: number;
  /** 값이 바뀔 때마다 금액 숫자와 막대 그래프가 0부터 다시 채워집니다. */
  animationTrigger?: number;
};

/** 파란 정산 요약 카드: 정산하기·정산받기 총 금액과 각 진행 막대 */
export function SettlementSummaryCard({
  sendAmount,
  sendProgress,
  receiveAmount,
  receiveProgress,
  animationTrigger,
}: SettlementSummaryCardProps) {
  return (
    <View style={styles.card}>
      <SettlementSummaryRow
        label="정산하기 총 금액"
        amount={sendAmount}
        progress={sendProgress}
        fillColor={Colors.progress}
        animationTrigger={animationTrigger}
      />
      <View style={styles.divider} />
      <SettlementSummaryRow
        label="정산받기 총 금액"
        amount={receiveAmount}
        progress={receiveProgress}
        fillColor={Colors.progressReceive}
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
    backgroundColor: Colors.main,
  },
  row: {
    gap: Spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  label: {
    flexShrink: 1,
    fontSize: FontSize.title,
    fontWeight: '600',
    color: Colors.black,
  },
  amount: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.black,
  },
  track: {
    height: 10,
    borderRadius: Radius.lg,
    backgroundColor: Colors.settlementTrack,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.lg,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.settlementDivider,
  },
});
