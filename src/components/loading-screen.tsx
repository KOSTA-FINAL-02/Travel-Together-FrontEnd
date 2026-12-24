import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';

type LoadingScreenProps = {
  /** 실제 내용과 비슷한 크기로 놓은 Skeleton 들 */
  children: ReactNode;
};

/** 첫 로딩 화면의 틀. 스크린 리더에는 자리 대신 "불러오는 중"으로 읽힙니다. */
export function LoadingScreen({ children }: LoadingScreenProps) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="불러오는 중"
      style={styles.screen}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    gap: Spacing.md,
    padding: Spacing.md,
    // 자리가 화면보다 길어도 스크롤 없이 잘립니다.
    overflow: 'hidden',
    backgroundColor: Colors.background,
  },
});
