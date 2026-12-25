import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PressableScale } from '@/components/pressable-scale';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';

type SuggestionCardProps = {
  message: string;
  onApply: () => void;
};

/** 투표가 끝난 뒤 AI 비서가 보내는 일정 제안 */
export function SuggestionCard({ message, onApply }: SuggestionCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <AppText style={styles.label}>AI 비서의 제안</AppText>
        <PressableScale
          accessibilityRole="button"
          hitSlop={8}
          onPress={onApply}
          feedback="fade"
        >
          <AppText style={styles.label}>적용하기</AppText>
        </PressableScale>
      </View>
      <AppText style={styles.message}>{message}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.sm + Spacing.xs,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.suggestion,
    boxShadow: Shadow.card,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { fontSize: FontSize.body, fontWeight: '500', color: Colors.black },
  message: { fontSize: FontSize.title, fontWeight: '600', color: Colors.black },
});
