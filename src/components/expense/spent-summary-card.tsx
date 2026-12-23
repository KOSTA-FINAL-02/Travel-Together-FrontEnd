import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { formatWon } from '@/components/expense/format-won';
import { useCountUp } from '@/components/expense/use-count-up';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

const BAR_DURATION_MS = 650;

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
