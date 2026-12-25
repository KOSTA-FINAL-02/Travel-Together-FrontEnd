import type { ReactNode } from 'react';
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import Animated, {
  css,
  cubicBezier,
  useReducedMotion,
} from 'react-native-reanimated';

import { Motion } from '@/constants/theme';

type PressableScaleProps = Omit<PressableProps, 'children' | 'style'> & {
  /**
   * scale: 살짝 줄어듭니다(버튼·카드·칩).
   * fade: 흐려집니다(아이콘만 있는 버튼, 너비를 채우는 목록 줄).
   */
  feedback?: 'scale' | 'fade';
  /** 눌렸을 때 움직이는 안쪽 View 의 모양 */
  style?: StyleProp<ViewStyle>;
  /** 누르는 영역의 배치(flex 등) */
  containerStyle?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** 누르면 살짝 줄어들거나 흐려지는 Pressable. 배경·테두리 색도 부드럽게 바뀝니다. */
export function PressableScale({
  feedback = 'scale',
  style,
  containerStyle,
  children,
  ...props
}: PressableScaleProps) {
  const isReducedMotion = useReducedMotion();
  const pressedStyle =
    feedback === 'fade' || isReducedMotion ? styles.faded : styles.scaled;

  // Link asChild 는 함수형 style 을 전달하지 못하므로, 효과는 안쪽 View 에 적용합니다.
  return (
    <Pressable {...props} style={containerStyle}>
      {({ pressed }) => (
        <Animated.View
          style={[transitions.base, style, pressed && pressedStyle]}
        >
          {children}
        </Animated.View>
      )}
    </Pressable>
  );
}

// 전환 속성(transition~)은 react-native 의 StyleSheet 타입에 없어 css.create 로 만듭니다.
const transitions = css.create({
  base: {
    opacity: 1,
    transform: [{ scale: 1 }],
    transitionProperty: [
      'transform',
      'opacity',
      'backgroundColor',
      'borderColor',
    ],
    transitionDuration: [Motion.press, Motion.press, Motion.fast, Motion.fast],
    transitionTimingFunction: cubicBezier(...Motion.easeOut),
  },
});

const styles = StyleSheet.create({
  scaled: { transform: [{ scale: 0.97 }] },
  faded: { opacity: 0.6 },
});
