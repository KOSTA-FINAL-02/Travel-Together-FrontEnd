import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { css, useReducedMotion } from 'react-native-reanimated';

import { Colors, Motion, Radius } from '@/constants/theme';

type SkeletonProps = {
  /** 자리의 크기와 모서리 */
  style?: StyleProp<ViewStyle>;
};

/** 내용을 불러오는 동안 보여 주는 회색 자리 하나. 천천히 밝아졌다 어두워집니다. */
export function Skeleton({ style }: SkeletonProps) {
  const isReducedMotion = useReducedMotion();
  if (isReducedMotion) return <View style={[styles.block, style]} />;
  return <Animated.View style={[styles.block, style, animations.pulse]} />;
}

const animations = css.create({
  pulse: {
    animationName: { from: { opacity: 1 }, to: { opacity: 0.5 } },
    animationDuration: Motion.pulse,
    animationIterationCount: 'infinite',
    animationDirection: 'alternate',
    animationTimingFunction: 'ease-in-out',
  },
});

const styles = StyleSheet.create({
  block: {
    borderRadius: Radius.card,
    borderCurve: 'continuous',
    backgroundColor: Colors.borderLight,
  },
});
