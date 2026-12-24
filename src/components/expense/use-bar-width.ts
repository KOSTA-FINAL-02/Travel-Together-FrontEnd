import { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';

import { COUNT_UP_DURATION_MS } from '@/components/expense/use-count-up';

/**
 * 진행 막대의 너비를 useCountUp 의 숫자와 같은 시간 동안 채웁니다. progress 는 0 ~ 1 입니다.
 * trigger 가 undefined 이면 애니메이션 없이 바로 채우고, 바뀌면 0 부터 다시 채웁니다.
 */
export function useBarWidth(progress: number, trigger?: number) {
  const isAnimated = trigger !== undefined;
  const [barProgress] = useState(
    () => new Animated.Value(isAnimated ? 0 : progress),
  );
  const prevTriggerRef = useRef(trigger);

  useEffect(() => {
    if (!isAnimated) {
      barProgress.setValue(progress);
      return;
    }

    const isTriggerChanged = prevTriggerRef.current !== trigger;
    prevTriggerRef.current = trigger;

    if (isTriggerChanged) {
      barProgress.setValue(0);
    }

    const animation = Animated.timing(barProgress, {
      toValue: progress,
      duration: COUNT_UP_DURATION_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    animation.start();

    return () => animation.stop();
  }, [barProgress, progress, trigger, isAnimated]);

  return barProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });
}
