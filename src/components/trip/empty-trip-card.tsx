import { Wallet } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { useLoginGuard } from '@/hooks/use-login-guard';

/** 여행이 없을 때 홈에 보이는 큰 점선 카드 */
export function EmptyTripCard() {
  const pushWithLogin = useLoginGuard();

  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => pushWithLogin('/trips/new')}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <Wallet size={32} color={Colors.black} />
      <AppText style={styles.title}>새로운 여행 시작하기</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    height: 212,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.border,
    backgroundColor: Colors.lightBlue,
  },
  pressed: { opacity: 0.6 },
  title: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.black },
});
