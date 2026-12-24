import type { ViewProps } from 'react-native';
import Animated, {
  css,
  cubicBezier,
  useReducedMotion,
} from 'react-native-reanimated';

import { Motion } from '@/constants/theme';

/** 화면 가운데 창의 카드. 나타날 때 살짝 커집니다. 흐릿하게 나타나는 것은 Modal 의 fade 가 합니다. */
export function PopInView({ style, ...props }: ViewProps) {
  const isReducedMotion = useReducedMotion();
  return (
    <Animated.View
      {...props}
      style={[style, !isReducedMotion && animations.popIn]}
    />
  );
}

const animations = css.create({
  popIn: {
    animationName: {
      from: { transform: [{ scale: 0.96 }] },
      to: { transform: [{ scale: 1 }] },
    },
    animationDuration: Motion.base,
    animationTimingFunction: cubicBezier(...Motion.easeOut),
  },
});
