import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

import { AppText } from '@/components/app-text';
import { PressableScale } from '@/components/pressable-scale';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type ChoiceChipProps = {
  label: string;
  icon?: LucideIcon;
  onPress: () => void;
};

/** 질문 말풍선 안에서 고르는 답. 한 줄에 놓인 것끼리 너비를 똑같이 나눕니다. */
export function ChoiceChip({ label, icon: Icon, onPress }: ChoiceChipProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      containerStyle={styles.container}
      style={styles.chip}
      onPress={onPress}
    >
      {Icon && <Icon size={20} color={Colors.brand} />}
      <AppText style={styles.label}>{label}</AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    minHeight: 46,
    paddingHorizontal: Spacing.xs,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.lightBlue,
  },
  label: {
    flexShrink: 1,
    fontSize: FontSize.title,
    lineHeight: 22,
    fontWeight: '600',
    textAlign: 'center',
    color: Colors.navy,
  },
});
