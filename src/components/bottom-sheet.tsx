import { type ReactNode, useEffect } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  type LayoutChangeEvent,
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { KeyboardFill } from '@/components/keyboard-fill';
import { Colors, Motion, Radius, Spacing } from '@/constants/theme';

/** 창을 이 비율보다 많이 끌어내리고 놓으면 닫습니다. */
const CLOSE_RATIO = 1 / 3;
/** 이보다 빠르게(초당 픽셀) 아래로 튕기면 조금만 끌었어도 닫습니다. */
const CLOSE_VELOCITY = 800;
/** 이만큼 아래로 움직여야 끌기로 봅니다. 머리말 안의 버튼을 누를 수 있게 합니다. */
const DRAG_START_DISTANCE = 8;
const BACKDROP_OPACITY = 0.4;
const EASE_OUT = Easing.bezier(...Motion.easeOut);

type BottomSheetProps = {
  /** 열 때만 렌더링하는 창은 넘기지 않습니다. */
  isVisible?: boolean;
  /** 손잡이 아래의 제목 줄. 이 부분을 끌어내려도 닫힙니다. */
  header: (close: () => void) => ReactNode;
  /** 제목 아래 내용. 창 안의 닫기 버튼은 close 를 불러야 내려가는 움직임이 보입니다. */
  children: (close: () => void) => ReactNode;
  /** 창이 다 내려간 뒤에 불립니다. */
  onClose: () => void;
  /** iOS 에서 창이 다 닫힌 뒤에 불립니다. */
  onDismiss?: () => void;
};

/** 하단 창의 틀: 어두운 배경, 아래에서 올라오는 창, 끌어내려 닫는 손잡이 */
export function BottomSheet({
  isVisible = true,
  header,
  children,
  onClose,
  onDismiss,
}: BottomSheetProps) {
  const { height: windowHeight } = useWindowDimensions();
  const isReducedMotion = useReducedMotion();
  /** 0 이면 다 올라온 상태, 1 이면 화면 아래로 다 내려간 상태 */
  const hiddenRatio = useSharedValue(1);
  /** 창이 내려가야 하는 거리. 크기를 재기 전에는 화면 높이로 둡니다. */
  const travel = useSharedValue(windowHeight);

  // 닫은 뒤 다시 열 때 아래에서부터 올라오게 되돌립니다.
  useEffect(() => {
    if (!isVisible) hiddenRatio.set(1);
  }, [isVisible, hiddenRatio]);

  function handleShow() {
    // '동작 줄이기'에서도 투명도는 바뀌어야 하므로 끄지 않습니다. 이동은 아래 sheetStyle 에서 뺍니다.
    hiddenRatio.set(
      withTiming(0, {
        duration: Motion.sheet,
        easing: EASE_OUT,
        reduceMotion: ReduceMotion.Never,
      }),
    );
  }

  function handleLayout(event: LayoutChangeEvent) {
    travel.set(event.nativeEvent.layout.height);
  }

  function close() {
    Keyboard.dismiss();
    hiddenRatio.set(
      withTiming(
        1,
        {
          duration: Motion.base,
          easing: EASE_OUT,
          reduceMotion: ReduceMotion.Never,
        },
        // 내려가는 중에 다시 닫으면 앞선 움직임은 finished 가 false 라 한 번만 불립니다.
        finished => {
          if (finished) scheduleOnRN(onClose);
        },
      ),
    );
  }

  const pan = usePanGesture({
    activeOffsetY: DRAG_START_DISTANCE,
    onUpdate: event => {
      const ratio = event.translationY / travel.get();
      hiddenRatio.set(Math.min(Math.max(ratio, 0), 1));
    },
    onDeactivate: event => {
      const isFlicked = event.velocityY > CLOSE_VELOCITY;
      if (!event.canceled && (isFlicked || hiddenRatio.get() > CLOSE_RATIO)) {
        scheduleOnRN(close);
        return;
      }
      hiddenRatio.set(
        withSpring(0, { duration: Motion.sheet, dampingRatio: 1 }),
      );
    },
  });

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: (1 - hiddenRatio.get()) * BACKDROP_OPACITY,
  }));
  const sheetStyle = useAnimatedStyle(() =>
    isReducedMotion
      ? { opacity: 1 - hiddenRatio.get() }
      : { transform: [{ translateY: hiddenRatio.get() * travel.get() }] },
  );

  return (
    <Modal
      transparent
      visible={isVisible}
      animationType="none"
      onShow={handleShow}
      onRequestClose={close}
      onDismiss={onDismiss}
    >
      {/* 안드로이드의 Modal 은 별도 창이라 제스처를 쓰려면 안에서 다시 감싸야 합니다. */}
      <GestureHandlerRootView style={styles.root}>
        <KeyboardAvoidingView style={styles.container} behavior="padding">
          <Animated.View style={[styles.backdrop, backdropStyle]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="닫기"
              style={styles.root}
              onPress={close}
            />
          </Animated.View>
          {/* 안전 영역은 화면에서의 위치로 계산되므로, 움직이는 창 바깥의 고정된 자리에서 잽니다.
              그만큼 비는 창 아래는 KeyboardFill 이 칠합니다. */}
          <SafeAreaView
            style={styles.slot}
            edges={['bottom']}
            pointerEvents="box-none"
            onLayout={handleLayout}
          >
            <Animated.View
              accessibilityViewIsModal
              style={[styles.sheet, sheetStyle]}
            >
              <KeyboardFill />
              <GestureDetector gesture={pan}>
                <View>
                  <View style={styles.handle} />
                  {header(close)}
                </View>
              </GestureDetector>
              {children(close)}
            </Animated.View>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const HANDLE_WIDTH = 36;

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: Colors.black },
  slot: { maxHeight: '85%' },
  sheet: {
    flexShrink: 1,
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    borderCurve: 'continuous',
  },
  handle: {
    alignSelf: 'center',
    width: HANDLE_WIDTH,
    height: Spacing.xs,
    marginTop: Spacing.sm,
    borderRadius: Radius.pill,
    backgroundColor: Colors.border,
  },
});
