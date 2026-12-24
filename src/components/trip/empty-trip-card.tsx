import { Wallet } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

import { AppText } from '@/components/app-text';
import { PressableScale } from '@/components/pressable-scale';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { useLoginGuard } from '@/hooks/use-login-guard';

/** 여행이 없을 때 홈에 보이는 큰 점선 카드 */
export function EmptyTripCard() {
  const pushWithLogin = useLoginGuard();

  return (
    <PressableScale
      accessibilityRole="link"
      onPress={() => pushWithLogin('/trips/new')}
      style={styles.card}
    >
      <Wallet size={32} color={Colors.black} />
      <AppText style={styles.title}>새로운 여행 시작하기</AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    height: 212,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.border,
    backgroundColor: Colors.lightBlue,
  },
  title: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.black },
});
