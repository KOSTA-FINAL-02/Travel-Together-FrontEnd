import { useTabTrigger } from 'expo-router/ui';
import { StyleSheet } from 'react-native';
import Animated, {
  css,
  cubicBezier,
  useReducedMotion,
} from 'react-native-reanimated';

import { Colors, Motion } from '@/constants/theme';

type TopTabIndicatorProps = {
  /** 왼쪽부터의 탭 이름. 탭 너비는 모두 같습니다. */
  names: readonly [string, ...string[]];
};

/** 여행 상세 상단 탭의 밑줄. 고른 탭으로 미끄러집니다. TabList 바로 아래에 둡니다. */
export function TopTabIndicator({ names }: TopTabIndicatorProps) {
  const isReducedMotion = useReducedMotion();
  const { getTrigger } = useTabTrigger({ name: names[0] });
  const index = names.findIndex(name => getTrigger(name)?.isFocused);
  if (index === -1) return null;

  return (
    <Animated.View
      style={[
        styles.indicator,
        !isReducedMotion && transitions.slide,
        {
          width: `${100 / names.length}%`,
          transform: [{ translateX: `${index * 100}%` }],
        },
      ]}
    />
  );
}

const INDICATOR_HEIGHT = 2;

const transitions = css.create({
  slide: {
    transitionProperty: 'transform',
    transitionDuration: Motion.base,
    transitionTimingFunction: cubicBezier(...Motion.easeOut),
  },
});

const styles = StyleSheet.create({
  indicator: {
    height: INDICATOR_HEIGHT,
    // 탭 버튼의 맨 아래에 겹칩니다.
    marginTop: -INDICATOR_HEIGHT,
    backgroundColor: Colors.main,
  },
});
