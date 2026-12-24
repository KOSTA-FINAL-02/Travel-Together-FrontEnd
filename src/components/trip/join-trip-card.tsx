import { KeyRound } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

import { AppText } from '@/components/app-text';
import { PressableScale } from '@/components/pressable-scale';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type JoinTripCardProps = {
  onPress: () => void;
};

/**
 * 홈의 "새로운 여행 시작하기" 아래에서, 받은 초대 코드로 여행에 참여하는 버튼.
 * 목록 안에 놓이므로 코드 입력 창은 여기서 띄우지 않고, 버튼을 놓은 화면이 목록 밖에 띄웁니다.
 */
export function JoinTripCard({ onPress }: JoinTripCardProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={onPress}
      style={styles.card}
    >
      <KeyRound size={20} color={Colors.brand} />
      <AppText style={styles.title}>코드로 여행 참여하기</AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    minHeight: 52,
    borderRadius: Radius.card,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: Colors.borderLight,
    backgroundColor: Colors.surface,
  },
  title: { fontSize: FontSize.body, fontWeight: '600', color: Colors.text },
});
