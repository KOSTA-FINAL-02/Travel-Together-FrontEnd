import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PressableScale } from '@/components/pressable-scale';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type BlocksErrorNoticeProps = {
  onRetry: () => void;
};

/** 차단 목록을 받지 못해 차단한 회원의 글을 숨기지 못했을 때, 글 위에 보여 줍니다. */
export function BlocksErrorNotice({ onRetry }: BlocksErrorNoticeProps) {
  return (
    <PressableScale
      feedback="fade"
      accessibilityRole="button"
      onPress={onRetry}
    >
      <View style={styles.container}>
        <AppText style={styles.text}>
          차단 목록을 불러오지 못해 차단한 사용자의 글도 보일 수 있어요.
        </AppText>
        <AppText style={styles.retry}>다시 시도</AppText>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.suggestion,
  },
  text: { flex: 1, fontSize: FontSize.sm, color: Colors.text },
  retry: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.blue },
});
