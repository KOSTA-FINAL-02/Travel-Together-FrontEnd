import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type ChoiceChipProps = {
  label: string;
  onPress: () => void;
};

export function ChoiceChip({ label, onPress }: ChoiceChipProps) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}>
      {({ pressed }) => (
        <View style={[styles.chip, pressed && styles.pressed]}>
          <AppText style={[styles.label, pressed && styles.pressedLabel]}>
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.main,
    borderRadius: Radius.card,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  pressed: { backgroundColor: Colors.main },
  label: { fontSize: FontSize.body, fontWeight: '600', color: Colors.main },
  pressedLabel: { color: Colors.surface },
});
