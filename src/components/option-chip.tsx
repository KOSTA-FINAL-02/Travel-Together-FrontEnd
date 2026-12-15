import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type OptionChipProps = {
  label: string;
  isSelected: boolean;
  onPress: () => void;
};

/** 하단 창에서 고르고 해제하는 칩 */
export function OptionChip({ label, isSelected, onPress }: OptionChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      onPress={onPress}
    >
      <View style={[styles.chip, isSelected && styles.selectedChip]}>
        <AppText style={[styles.label, isSelected && styles.selectedLabel]}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: Spacing.sm + Spacing.xs,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.blue,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
  },
  selectedChip: { backgroundColor: Colors.blue },
  label: { fontSize: FontSize.body, color: Colors.black },
  selectedLabel: { color: Colors.surface },
});
