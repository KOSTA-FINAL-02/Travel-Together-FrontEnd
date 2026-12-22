import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Colors, FontSize, Spacing } from '@/constants/theme';

/** 주소의 여행 번호가 잘못됐을 때 지출 화면들이 대신 보여 주는 안내 */
export function InvalidTripNotice() {
  return (
    <View style={styles.center}>
      <AppText style={styles.message}>여행 정보를 찾을 수 없어요.</AppText>
      <Button
        title="뒤로 가기"
        variant="secondary"
        // 주소로 바로 들어오면 돌아갈 화면이 없어 홈으로 갑니다.
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace('/')
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.background,
  },
  message: { fontSize: FontSize.body, color: Colors.textSecondary },
});
