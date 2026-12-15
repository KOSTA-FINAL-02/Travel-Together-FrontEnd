import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { formatWon } from '@/components/expense/format-won';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type SpentSummaryCardProps = {
  title: string;
  amount: number;
  /** 0 ~ 1 */
  progress: number;
  /** 진행 막대 아래 내용 */
  children?: ReactNode;
};

/** 파란 요약 카드: 제목, 큰 금액, 진행 막대 */
export function SpentSummaryCard({
  title,
  amount,
  progress,
  children,
}: SpentSummaryCardProps) {
  const percent =
    `${Math.round(Math.min(Math.max(progress, 0), 1) * 100)}%` as const;

  return (
    <View style={styles.card}>
      <AppText style={styles.title}>{title}</AppText>
      <AppText style={styles.amount}>{formatWon(amount)}</AppText>
      <View style={styles.track}>
        <View style={[styles.fill, { width: percent }]} />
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
