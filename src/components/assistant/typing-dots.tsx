import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';

const DOT_SIZE = 7;
/** 점 하나가 올라갔다 내려오는 데 걸리는 절반의 시간(ms) */
const HOP_DURATION = 250;
/** 다음 점이 움직이기 시작하기까지의 간격(ms) */
const STAGGER_DELAY = 150;

/** 진행 중임을 보여 주는, 차례로 뛰는 점 세 개. 글과 함께 쓰므로 스크린 리더는 읽지 않습니다. */
export function TypingDots() {
  const [values] = useState(() => [0, 1, 2].map(() => new Animated.Value(0)));

  useEffect(() => {
    const hops = values.map(value =>
      Animated.sequence([
        Animated.timing(value, {
          toValue: 1,
          duration: HOP_DURATION,
          useNativeDriver: true,
        }),
        Animated.timing(value, {
          toValue: 0,
          duration: HOP_DURATION,
          useNativeDriver: true,
        }),
      ]),
    );
    const loop = Animated.loop(Animated.stagger(STAGGER_DELAY, hops));
    loop.start();
    return () => loop.stop();
  }, [values]);

  return (
    <View
      style={styles.row}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {values.map((value, index) => (
        <Animated.View
          key={index}
          style={[
            styles.dot,
            {
              opacity: value.interpolate({
                inputRange: [0, 1],
                outputRange: [0.4, 1],
              }),
              transform: [
                {
                  translateY: value.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -Spacing.xs],
                  }),
                },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.xs,
    // 점이 뛰어올라도 윗줄 글자에 닿지 않게 띄웁니다.
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xs,
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: Radius.pill,
    backgroundColor: Colors.main,
  },
});
