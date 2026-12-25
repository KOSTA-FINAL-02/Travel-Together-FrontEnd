import type { ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { formatWon } from '@/components/expense/format-won';
import { useBarWidth } from '@/components/expense/use-bar-width';
import { useCountUp } from '@/components/expense/use-count-up';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type SpentSummaryCardProps = {
  title: string;
  amount: number;
  /** 0 ~ 1 */
  progress: number;
  /** 값이 바뀔 때마다 금액 숫자와 막대 그래프가 0부터 다시 채워집니다. */
  animationTrigger?: number;
  /** 진행 막대 아래 내용 */
  children?: ReactNode;
};

/** 파란 요약 카드: 제목, 큰 금액, 진행 막대 */
export function SpentSummaryCard({
  title,
  amount,
  progress,
  animationTrigger,
  children,
}: SpentSummaryCardProps) {
  const clampedProgress = Math.min(Math.max(progress, 0), 1);
  const displayAmount = useCountUp(amount, animationTrigger);
  const animatedWidth = useBarWidth(clampedProgress, animationTrigger);

  return (
    <View style={styles.card}>
      <AppText style={styles.title}>{title}</AppText>
      <AppText style={styles.amount}>{formatWon(displayAmount)}</AppText>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, { width: animatedWidth }]} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.card,
    borderCurve: 'continuous',
    backgroundColor: Colors.main,
  },
  title: { fontSize: FontSize.body, fontWeight: '700', color: Colors.surface },
  amount: {
    marginBottom: Spacing.xs,
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.surface,
  },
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
});
