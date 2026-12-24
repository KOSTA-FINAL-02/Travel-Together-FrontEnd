import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type OptionChipProps = {
  label: string;
  /** 글자 앞에 둘 아이콘 */
  icon?: LucideIcon;
  isSelected: boolean;
  /** true 면 누를 수 없고 흐리게 보입니다. 넘기지 않으면 누를 수 있습니다. */
  isDisabled?: boolean;
  onPress: () => void;
};

/** 하단 창에서 고르고 해제하는 칩 */
export function OptionChip({
  label,
  icon: Icon,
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
      {({ pressed }) => (
        <View
          style={[
            styles.chip,
            isSelected && styles.selectedChip,
            isDisabled && styles.disabledChip,
            pressed && styles.pressed,
          ]}
        >
          {Icon !== undefined && (
            <Icon
              size={FontSize.body}
              color={isSelected ? Colors.blue : Colors.textSecondary}
            />
          )}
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
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
    paddingHorizontal: Spacing.sm + Spacing.xs,
    paddingVertical: Spacing.sm,
    // 고를 때 크기가 달라지지 않게 두 상태 모두 테두리를 둡니다.
    borderWidth: 1,
    borderColor: Colors.stroke,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
  },
  selectedChip: {
    borderColor: Colors.blue,
    backgroundColor: Colors.lightBlue,
  },
  pressed: { opacity: 0.6 },
  label: { fontSize: FontSize.body, color: Colors.text },
  selectedLabel: { fontWeight: '700', color: Colors.blue },
  disabledChip: { borderColor: Colors.border },
  disabledLabel: { color: Colors.textHint },
});
