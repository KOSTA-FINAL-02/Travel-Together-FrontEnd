import { usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Motion, Spacing } from '@/constants/theme';

/** app.json 의 expo-splash-screen imageWidth 와 같아야 로고가 튀지 않고 이어집니다. */
const LOGO_SIZE = 140;
/** splash-icon.png 와 같은 여백이 되는 보이는 영역 */
const LOGO_VIEW_BOX = '118.154 121.154 787.692 787.692';

const MAP_PATH =
  'M140 312Q140 273 177 262L388 196L636 274L836 212Q884 200 884 250V716Q884 756 844 770L636 834L388 756L190 818Q140 832 140 782Z';
const RIVER_PATH =
  'M140 573C286 534 407 549 505 615C602 677 745 570 884 433V576C741 700 600 782 463 712C371 665 256 645 140 682Z';
const LAND_PATH =
  'M140 362C240 320 330 260 388 196L177 262Q140 273 140 312ZM657 828C695 730 780 675 884 650V716Q884 756 844 770Z';
const FOLD_PATH = 'M388 196L636 274V834L388 756Z';
const ROUTE_PATH =
  'M250 712C293 507 402.7 411.3 546 462C638.4 494.7 683 445 760 330';
/** ROUTE_PATH 의 길이(726)보다 조금 길게 잡아 끝이 비지 않게 합니다. */
const ROUTE_LENGTH = 728;

/** 처음 화면이 사라진 뒤부터 센 시각(ms) */
const ROUTE_DELAY = 150;
const ROUTE_DURATION = 600;
const PIN_DELAY = 650;
const NAME_DELAY = 750;
const SLOGAN_DELAY = 850;
const LEAVE_DELAY = 1450;
/** 동작 줄이기를 켰을 때 완성된 모습을 보여 주는 시간 */
const REDUCED_LEAVE_DELAY = 600;
/** 이름과 문구가 떠오르는 거리 */
const TEXT_RISE = Spacing.sm;

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/**
 * 앱을 켤 때 처음 화면(app.json 의 스플래시)에 이어 지도 위로 길을 그리고 앱을 보여 줍니다.
 * 푸시나 초대 링크로 다른 화면이 열리면 바로 사라집니다.
 */
export function AnimatedSplash() {
  const pathname = usePathname();
  const isReducedMotion = useReducedMotion();
  const [isFinished, setIsFinished] = useState(false);

  const start = isReducedMotion ? 1 : 0;
  const route = useSharedValue(start);
  const pin = useSharedValue(start);
  const name = useSharedValue(start);
  const slogan = useSharedValue(start);
  const cover = useSharedValue(1);

  // 한 번 건너뛰면 홈으로 돌아와도 다시 나오지 않습니다.
  if (!isFinished && pathname !== '/') setIsFinished(true);

  useEffect(() => {
    const easeOut = Easing.bezier(...Motion.easeOut);
    if (!isReducedMotion) {
      const appear = { duration: Motion.sheet, easing: easeOut };
      route.set(
        withDelay(
          ROUTE_DELAY,
          withTiming(1, {
            duration: ROUTE_DURATION,
            easing: Easing.bezier(...Motion.easeInOut),
          }),
        ),
      );
      pin.set(withDelay(PIN_DELAY, withTiming(1, appear)));
      name.set(withDelay(NAME_DELAY, withTiming(1, appear)));
      slogan.set(withDelay(SLOGAN_DELAY, withTiming(1, appear)));
    }
    // 흐려지는 것은 이동이 아니므로 동작 줄이기를 켜도 남깁니다.
    // 시간을 타이머로 재므로 애니메이션이 멈춰도 앱을 가리지 않습니다.
    const leaveTimer = setTimeout(
      () => {
        cover.set(
          withTiming(0, { duration: Motion.base, easing: easeOut }, () => {
            scheduleOnRN(setIsFinished, true);
          }),
        );
      },
      isReducedMotion ? REDUCED_LEAVE_DELAY : LEAVE_DELAY,
    );
    return () => clearTimeout(leaveTimer);
  }, [cover, isReducedMotion, name, pin, route, slogan]);

  const coverStyle = useAnimatedStyle(() => ({ opacity: cover.get() }));
  const routeProps = useAnimatedProps(() => ({
    strokeDashoffset: ROUTE_LENGTH * (1 - route.get()),
  }));
  const pinHaloProps = useAnimatedProps(() => ({
    r: 78 * (0.6 + 0.4 * pin.get()),
    opacity: pin.get(),
  }));
  const pinProps = useAnimatedProps(() => ({
    r: 58 * (0.6 + 0.4 * pin.get()),
    opacity: pin.get(),
  }));
  const nameStyle = useAnimatedStyle(() => ({
    opacity: name.get(),
    transform: [{ translateY: TEXT_RISE * (1 - name.get()) }],
  }));
  const sloganStyle = useAnimatedStyle(() => ({
    opacity: slogan.get(),
    transform: [{ translateY: TEXT_RISE * (1 - slogan.get()) }],
  }));

  if (isFinished) return null;

  return (
    <Animated.View
      style={[styles.cover, coverStyle]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={LOGO_SIZE} height={LOGO_SIZE} viewBox={LOGO_VIEW_BOX}>
        <Path d={MAP_PATH} fill={Colors.background} />
        <Path d={RIVER_PATH} fill={Colors.main} fillOpacity={0.55} />
        <Path d={LAND_PATH} fill={Colors.mapLand} />
        <AnimatedPath
          animatedProps={routeProps}
          d={ROUTE_PATH}
          fill="none"
          stroke={Colors.surface}
          strokeWidth={84}
          strokeDasharray={[ROUTE_LENGTH, ROUTE_LENGTH]}
        />
        <AnimatedPath
          animatedProps={routeProps}
          d={ROUTE_PATH}
          fill="none"
          stroke={Colors.brand}
          strokeWidth={44}
          strokeDasharray={[ROUTE_LENGTH, ROUTE_LENGTH]}
        />
        <Circle
          cx={250}
          cy={712}
          r={40}
          fill={Colors.surface}
          stroke={Colors.brand}
          strokeWidth={32}
        />
        <Path d={FOLD_PATH} fill={Colors.main} fillOpacity={0.175} />
        <AnimatedCircle
          animatedProps={pinHaloProps}
          cx={760}
          cy={330}
          fill={Colors.surface}
        />
        <AnimatedCircle
          animatedProps={pinProps}
          cx={760}
          cy={330}
          fill={Colors.mapSelected}
        />
      </Svg>
      {/* 로고가 화면 한가운데에 있도록 글자는 자리를 차지하지 않게 둡니다. */}
      <View style={styles.texts}>
        <Animated.View style={nameStyle}>
          <AppText style={styles.name}>Travel Together</AppText>
        </Animated.View>
        <Animated.View style={sloganStyle}>
          <AppText style={styles.slogan}>같이 짜고, 같이 떠나요</AppText>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.main,
  },
  texts: {
    position: 'absolute',
    top: '50%',
    left: Spacing.md,
    right: Spacing.md,
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: LOGO_SIZE / 2 + Spacing.sm,
  },
  name: {
    color: Colors.surface,
    fontSize: FontSize.xl,
    fontWeight: '700',
  },
  slogan: { color: Colors.surface, fontSize: FontSize.body },
});
