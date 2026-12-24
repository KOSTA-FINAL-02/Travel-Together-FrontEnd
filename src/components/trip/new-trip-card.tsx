import { MapPinned } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PressableScale } from '@/components/pressable-scale';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { useLoginGuard } from '@/hooks/use-login-guard';

export function NewTripCard() {
  const pushWithLogin = useLoginGuard();

  return (
    <PressableScale
      accessibilityRole="link"
      onPress={() => pushWithLogin('/trips/new')}
      style={styles.card}
    >
      <View style={styles.heading}>
        <MapPinned size={24} color={Colors.brand} />
        <AppText style={styles.title}>새로운 여행 시작하기</AppText>
      </View>
      <AppText style={styles.description}>
        이름, 인원, 일정만 고르면 돼요
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.md,
    gap: Spacing.sm,
    borderRadius: Radius.card,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: Colors.borderLight,
    backgroundColor: Colors.surface,
  },
  heading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  title: { fontSize: FontSize.title, fontWeight: '700', color: Colors.text },
  description: {
    fontSize: FontSize.body,
    lineHeight: 18,
    color: Colors.textSecondary,
  },
});
