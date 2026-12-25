import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type StepProgressProps = {
  current: number;
  total: number;
};

export function StepProgress({ current, total }: StepProgressProps) {
  return (
    <View
      style={styles.container}
      accessible
      accessibilityLabel={`${total}단계 중 ${current}단계`}
    >
      <View style={styles.bars}>
        {Array.from({ length: total }, (_, index) => (
          <View
            key={index}
            style={[styles.bar, index < current && styles.filled]}
          />
        ))}
      </View>
      <AppText style={styles.count}>
        {current}/{total}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  bars: { flex: 1, flexDirection: 'row', gap: Spacing.sm },
  bar: {
    flex: 1,
    height: 3,
    borderRadius: Radius.sm,
    backgroundColor: Colors.borderLight,
  },
  filled: { backgroundColor: Colors.main },
  count: { fontSize: FontSize.xs, color: Colors.textSecondary },
});
