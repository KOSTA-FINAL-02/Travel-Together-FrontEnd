import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type OptionChipProps = {
  label: string;
  isSelected: boolean;
  /** true 면 누를 수 없고 흐리게 보입니다. 넘기지 않으면 누를 수 있습니다. */
  isDisabled?: boolean;
  onPress: () => void;
};

/** 하단 창에서 고르고 해제하는 칩 */
export function OptionChip({
  label,
  isSelected,
  isDisabled = false,
  onPress,
}: OptionChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected, disabled: isDisabled }}
      disabled={isDisabled}
      onPress={onPress}
    >
      <View
        style={[
          styles.chip,
          isSelected && styles.selectedChip,
          isDisabled && styles.disabledChip,
        ]}
      >
        <AppText
          style={[
            styles.label,
            isSelected && styles.selectedLabel,
            isDisabled && styles.disabledLabel,
          ]}
        >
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
  disabledChip: { borderColor: Colors.border },
  disabledLabel: { color: Colors.textHint },
});
