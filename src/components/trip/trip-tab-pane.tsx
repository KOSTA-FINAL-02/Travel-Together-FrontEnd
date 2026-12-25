import { type PropsWithChildren, useEffect, useState } from 'react';
import { Keyboard, StyleSheet } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Colors, Motion } from '@/constants/theme';

type TripTabPaneProps = PropsWithChildren<{
  /** 이 탭의 순서(왼쪽부터 0) */
  index: number;
  /** 골라진 탭의 순서. 탭 위에 다른 화면이 열려도 바뀌지 않습니다. */
  selectedIndex: number;
  /** 바로 전에 골라져 있던 탭의 순서. 아직 탭을 옮기지 않았으면 null 입니다. */
  previousIndex: number | null;
}>;

/**
 * 여행 안 탭 하나의 화면. 나가는 탭과 들어오는 탭이 나란히 붙어 탭 순서대로 넘어갑니다.
 * 동작 줄이기에서는 옆으로 움직이지 않고 서서히 바뀝니다.
 */
export function TripTabPane({
  index,
  selectedIndex,
  previousIndex,
  children,
}: TripTabPaneProps) {
  const isReducedMotion = useReducedMotion();
  // 0 이면 제자리, 1 이면 화면 오른쪽 밖, -1 이면 왼쪽 밖입니다.
  const side = Math.sign(index - selectedIndex);
  const isSelected = side === 0;
  const isPrevious = index === previousIndex;
  const [hasLeft, setHasLeft] = useState(!isSelected);
  if (isSelected && hasLeft) setHasLeft(false);
  // 처음 여는 탭은 고른 뒤에 그려지므로, 바로 전 탭을 보고 들어올 쪽에서 시작합니다.
  const [initialOffset] = useState(() =>
    isSelected && previousIndex !== null
      ? Math.sign(index - previousIndex)
      : side,
  );
  const offset = useSharedValue(initialOffset);

  // 정리 함수에서 되돌리지 않습니다. 이 화면 위에 다른 화면이 열릴 때도 정리 함수가 실행됩니다.
  useEffect(() => {
    if (!isSelected && !isPrevious) {
      // 다음에 들어올 쪽에 미리 둡니다.
      offset.set(side);
      return;
    }
    if (!isSelected) Keyboard.dismiss();
    offset.set(
      withTiming(
        side,
        {
          duration: isReducedMotion ? Motion.base : Motion.tab,
          easing: Easing.bezier(...Motion.easeSlide),
          reduceMotion: ReduceMotion.Never,
        },
        finished => {
          if (finished && side !== 0) scheduleOnRN(setHasLeft, true);
        },
      ),
    );
  }, [side, isSelected, isPrevious, isReducedMotion, offset]);

  const slideStyle = useAnimatedStyle(() =>
    isReducedMotion
      ? { opacity: 1 - Math.abs(offset.get()) }
      : { transform: [{ translateX: `${offset.get() * 100}%` }] },
  );
  const isShown = isSelected || (isPrevious && !hasLeft);

  return (
    <Animated.View
      pointerEvents={isSelected ? 'auto' : 'none'}
      style={[styles.pane, slideStyle, !isShown && styles.hidden]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pane: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.background,
  },
  hidden: { display: 'none' },
});
