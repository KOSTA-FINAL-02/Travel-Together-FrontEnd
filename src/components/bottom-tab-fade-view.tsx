import { useNavigationState, useRoute } from 'expo-router/react-navigation';
import { type PropsWithChildren, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Colors, Motion } from '@/constants/theme';

/** 하단 탭 화면의 맨 바깥에 둡니다. 탭을 고르면 내용이 서서히 나타납니다. */
export function BottomTabFadeView({ children }: PropsWithChildren) {
  const { key } = useRoute();
  // 화면이 보이는지(useIsFocused)로 판단하면, 탭 위에 열린 여행 화면을 닫을 때도 다시 나타납니다.
  const isSelected = useNavigationState(
    state => state.routes[state.index]?.key === key,
  );
  const opacity = useSharedValue(isSelected ? 1 : 0);

  // 정리 함수에서 숨기지 않습니다. 정리 함수는 탭 위에 다른 화면이 열릴 때도 실행되어,
  // 뒤로 왔을 때 탭을 옮기지 않았는데도 내용이 다시 나타납니다.
  useEffect(() => {
    if (!isSelected) {
      opacity.set(0);
      return;
    }
    opacity.set(
      withTiming(1, {
        duration: Motion.base,
        easing: Easing.bezier(...Motion.easeSlide),
        // 움직임이 없는 효과라 '동작 줄이기'에서도 그대로 둡니다.
        reduceMotion: ReduceMotion.Never,
      }),
    );
  }, [isSelected, opacity]);

  const fadeStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return (
    <View style={styles.screen}>
      <Animated.View style={[styles.content, fadeStyle]}>
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { flex: 1 },
});
