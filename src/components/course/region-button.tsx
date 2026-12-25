import { MapPin } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

import { AppText } from '@/components/app-text';
import { PressableScale } from '@/components/pressable-scale';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';

type RegionButtonProps = {
  onPress: () => void;
};

/** 코스 탭 지도 위에 띄우는 [여행지 선택] 버튼. 방장이 지역을 나중에 정하기로 했을 때만 보입니다. */
export function RegionButton({ onPress }: RegionButtonProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={onPress}
      style={styles.button}
    >
      <MapPin size={FontSize.xs} color={Colors.main} />
      <AppText style={styles.label}>여행지 선택</AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm + Spacing.xs,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  label: { fontSize: FontSize.xs, fontWeight: '600', color: Colors.text },
});
