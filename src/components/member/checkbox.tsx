import { Square, SquareCheck } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

import { AppText } from '@/components/app-text';
import { PressableScale } from '@/components/pressable-scale';
import { Colors, FontSize, Spacing } from '@/constants/theme';

type CheckboxProps = {
  label: string;
  isChecked: boolean;
  onChange: (isChecked: boolean) => void;
};

export function Checkbox({ label, isChecked, onChange }: CheckboxProps) {
  const Icon = isChecked ? SquareCheck : Square;

  return (
    <PressableScale
      feedback="fade"
      accessibilityRole="checkbox"
      accessibilityState={{ checked: isChecked }}
      aria-checked={isChecked}
      hitSlop={Spacing.sm}
      onPress={() => onChange(!isChecked)}
      style={styles.container}
    >
      <Icon color={isChecked ? Colors.main : Colors.textSecondary} size={16} />
      <AppText style={styles.label}>{label}</AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  label: { fontSize: FontSize.body, color: Colors.black },
});
