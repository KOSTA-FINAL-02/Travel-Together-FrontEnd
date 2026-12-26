import { StyleSheet } from 'react-native';

import { AppText } from '@/components/app-text';
import { PressableScale } from '@/components/pressable-scale';
import { Colors, FontSize, Spacing } from '@/constants/theme';

type TextLinkProps = {
  title: string;
  disabled?: boolean;
  onPress: () => void;
};

/** 큰 버튼 아래에 두는 글자만 있는 버튼 */
export function TextLink({ title, disabled = false, onPress }: TextLinkProps) {
  return (
    <PressableScale
      feedback="fade"
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.container, disabled && styles.disabled]}
    >
      <AppText style={styles.label}>{title}</AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
  },
  disabled: { opacity: 0.4 },
  label: { fontSize: FontSize.body, fontWeight: '600', color: Colors.brand },
});
