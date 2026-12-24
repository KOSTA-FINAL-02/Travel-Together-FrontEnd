import { useState } from 'react';
import type { ViewProps } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { Motion } from '@/constants/theme';

type FadeInViewProps = ViewProps & {
  /** 처음 그릴 때만 봅니다. false 면(받아 둔 데이터로 바로 그림) 바로 보입니다. */
  isAnimated: boolean;
};

/** 로딩이 끝난 뒤 서서히 나타나는 화면 내용 */
export function FadeInView({ isAnimated, ...props }: FadeInViewProps) {
  const [entering] = useState(() =>
    isAnimated
      ? FadeIn.duration(Motion.base).reduceMotion(ReduceMotion.Never)
      : undefined,
  );
  return <Animated.View entering={entering} {...props} />;
}
