import { ChevronLeft } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  Animated,
  BackHandler,
  Keyboard,
  PanResponder,
  StyleSheet,
  View,
} from 'react-native';
import {
  useNativeGesture,
  usePanGesture,
  useSimultaneousGestures,
} from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PlaceDetailContent } from '@/components/place/place-detail-content';
import { PressableScale } from '@/components/pressable-scale';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import {
  type PlaceDetailRequest,
  usePlaceDetailStore,
} from '@/stores/place-detail-store';

/** 상세를 보여 주는 가장 낮은 높이(화면 높이 대비). 목록 시트가 이보다 낮으면 여기까지 올립니다. */
const MIN_HEIGHT_RATIO = 0.45;
/** 이 속도(px/ms)보다 빠르게 밀면 거리와 상관없이 그 방향으로 갑니다. */
const FLING_VELOCITY = 0.5;
/** 손가락이 이만큼 움직여야 끌기로 봅니다. 탭과 구분합니다. */
const DRAG_THRESHOLD = 4;

/** 상세 시트가 처음 멈추는 높이. 지도 화면들이 마커를 둘 위치를 잡는 데도 씁니다. */
export function getDetailHeight(startHeight: number, screenHeight: number) {
  return Math.max(startHeight, Math.round(screenHeight * MIN_HEIGHT_RATIO));
}

/**
 * 장소 상세 바텀시트. 목록 시트의 높이에서 바로 시작해 같은 시트의 내용이 바뀐 것처럼 보입니다.
 * 반만 올라온 상태에서는 뒤의 지도를 만질 수 있고, 끝까지 올리면 화면 헤더 아래까지 덮어 하나의 화면처럼
 * 보입니다. 화면의 위 탭 위에도 그려야 하므로 앱의 가장 바깥에 한 번만 둡니다.
 */
export function PlaceDetailSheet() {
  const request = usePlaceDetailStore(state => state.request);
  const layout = usePlaceDetailStore(state => state.layout);
  const closePlaceDetail = usePlaceDetailStore(state => state.closePlaceDetail);
  const [height, setHeight] = useState(0);
  const isOpen = request !== null;

  // 안드로이드 뒤로 버튼은 화면을 나가지 않고 상세만 닫습니다.
  useEffect(() => {
    if (!isOpen) return;
    // 검색 중에 열면 키보드가 시트 아래를 가립니다.
    Keyboard.dismiss();
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        closePlaceDetail();
        return true;
      },
    );
    return () => subscription.remove();
  }, [isOpen, closePlaceDetail]);

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="box-none"
      onLayout={event => setHeight(event.nativeEvent.layout.height)}
    >
      {request !== null && height > 0 && (
        <DetailPanel
          request={request}
          startHeight={layout.startHeight}
          fullHeight={height - layout.headerHeight}
          // 헤더 아래에서 멈추면 상태 표시줄을 따로 비울 필요가 없습니다.
          hasHeader={layout.headerHeight > 0}
          onClose={closePlaceDetail}
        />
      )}
    </View>
  );
}

/** 끌기 중에 필요한 최신 값(지금 높이, 시트가 멈출 높이, 알림 함수)을 들고 있습니다. */
class PanelTracker {
  halfHeight = 0;
  fullHeight = 0;
  isFull = false;
  /** 본문의 스크롤 위치 */
  private scrollY = 0;
  /** 본문의 맨 위에서 시작한 끌기면 true. 시트를 내립니다. */
  isPulling = false;
  private height = 0;
  private startHeight = 0;
  private onSettle: (target: 'full' | 'half') => void = () => {};

  update(
    halfHeight: number,
    fullHeight: number,
    isFull: boolean,
    onSettle: (target: 'full' | 'half') => void,
  ) {
    this.halfHeight = halfHeight;
    this.fullHeight = fullHeight;
    this.isFull = isFull;
    this.onSettle = onSettle;
  }

  setHeight(height: number) {
    this.height = height;
  }

  startDrag() {
    this.startHeight = this.height;
  }

  setScrollY(offset: number) {
    this.scrollY = offset;
  }

  startPull() {
    this.isPulling = this.scrollY <= 0;
    this.startDrag();
  }

  /** 처음 높이보다 아래로는 내려가지 않습니다. 닫기는 뒤로 버튼으로만 합니다. */
  clamp(dy: number) {
    return Math.min(
      Math.max(this.startHeight - dy, this.halfHeight),
      this.fullHeight,
    );
  }

  /** 놓은 속도가 빠르면 그 방향으로, 아니면 가까운 쪽으로 갑니다. */
  finishDrag(velocityY: number) {
    const middle = (this.halfHeight + this.fullHeight) / 2;
    const isFullNext =
      Math.abs(velocityY) > FLING_VELOCITY
        ? velocityY < 0
        : this.height > middle;
    this.onSettle(isFullNext ? 'full' : 'half');
  }
}

type DetailPanelProps = {
  request: PlaceDetailRequest;
  startHeight: number;
  fullHeight: number;
  hasHeader: boolean;
  onClose: () => void;
};

function DetailPanel({
  request,
  startHeight,
  fullHeight,
  hasHeader,
  onClose,
}: DetailPanelProps) {
  const insets = useSafeAreaInsets();
  const halfHeight = Math.min(
    getDetailHeight(startHeight, fullHeight),
    fullHeight,
  );
  const [isFull, setIsFull] = useState(false);
  // 위치가 아니라 높이를 바꿉니다. 반만 올라와도 아래의 버튼 줄이 화면 안에 있게 합니다.
  const [panelHeight] = useState(() => new Animated.Value(startHeight));
  const [tracker] = useState(() => new PanelTracker());

  function moveTo(height: number) {
    Animated.spring(panelHeight, {
      toValue: height,
      useNativeDriver: false,
      bounciness: 0,
    }).start();
  }

  /** 목록 시트의 높이로 돌아간 뒤 닫아, 내용만 목록으로 바뀌어 보이게 합니다. */
  function close() {
    const closingRequest = request;
    Animated.spring(panelHeight, {
      toValue: startHeight,
      useNativeDriver: false,
      bounciness: 0,
      // 목표에 거의 다 왔으면 끝내, 닫히는 것이 늦게 느껴지지 않게 합니다.
      restDisplacementThreshold: 2,
      restSpeedThreshold: 2,
    }).start(({ finished }) => {
      // 내려가는 사이에 다른 장소를 열었으면 그 상세는 닫지 않습니다.
      const current = usePlaceDetailStore.getState().request;
      if (finished && current === closingRequest) onClose();
    });
  }

  useEffect(() => {
    tracker.update(halfHeight, fullHeight, isFull, target => {
      // 상태가 그대로여도 제자리로 돌아가도록 직접 움직입니다.
      moveTo(target === 'full' ? fullHeight : halfHeight);
      setIsFull(target === 'full');
    });
  });

  useEffect(() => {
    const id = panelHeight.addListener(({ value }) => tracker.setHeight(value));
    return () => panelHeight.removeListener(id);
  }, [panelHeight, tracker]);

  // 목록 시트보다 높여야 하면 그만큼만 올립니다.
  // 요청이 바뀔 때도 다시 움직여, 앞 상세를 닫던 애니메이션을 멈춥니다.
  useEffect(() => {
    Animated.spring(panelHeight, {
      toValue: halfHeight,
      useNativeDriver: false,
      bounciness: 0,
    }).start();
  }, [panelHeight, halfHeight, request]);

  const [panResponder] = useState(() =>
    PanResponder.create({
      // 안의 버튼·목록보다 먼저 세로 끌기를 가져옵니다. 누르기는 그대로 안으로 갑니다.
      onMoveShouldSetPanResponderCapture: (_, gesture) =>
        Math.abs(gesture.dy) > DRAG_THRESHOLD &&
        Math.abs(gesture.dy) > Math.abs(gesture.dx),
      onPanResponderGrant: () => tracker.startDrag(),
      onPanResponderMove: (_, gesture) =>
        panelHeight.setValue(tracker.clamp(gesture.dy)),
      onPanResponderRelease: (_, gesture) => tracker.finishDrag(gesture.vy),
      onPanResponderTerminate: (_, gesture) => tracker.finishDrag(gesture.vy),
    }),
  );

  // 끝까지 올라온 상태에서는 본문을 스크롤합니다. 본문의 맨 위에서 아래로 끌면 시트를 내립니다.
  const nativeScroll = useNativeGesture({
    enabled: isFull,
    disableReanimated: true,
  });
  const pullDown = usePanGesture({
    enabled: isFull,
    disableReanimated: true,
    runOnJS: true,
    // 아래로 끌 때만 잡고, 위로 올리는 것은 스크롤에 맡깁니다.
    activeOffsetY: 8,
    failOffsetY: -8,
    onActivate: () => tracker.startPull(),
    onUpdate: event => {
      if (!tracker.isPulling) return;
      panelHeight.setValue(tracker.clamp(event.translationY));
    },
    onDeactivate: event => {
      if (!tracker.isPulling) return;
      // PanResponder 와 같은 단위(px/ms)로 맞춥니다.
      tracker.finishDrag(event.velocityY / 1000);
    },
  });
  const scrollGesture = useSimultaneousGestures(pullDown, nativeScroll);

  // 끝까지 올라갈수록 상태 표시줄만큼 띄우고 모서리를 폅니다.
  const range = {
    inputRange: [halfHeight, fullHeight],
    extrapolate: 'clamp' as const,
  };
  const paddingTop = panelHeight.interpolate({
    ...range,
    outputRange: [0, hasHeader ? 0 : insets.top],
  });
  const radius = panelHeight.interpolate({
    ...range,
    outputRange: [Radius.lg, 0],
  });

  // 끝까지 올려 화면을 채우면 손잡이 선을 지웁니다. 자리는 남아 있어 그대로 끌어 내릴 수 있습니다.
  const handleOpacity = panelHeight.interpolate({
    inputRange: [halfHeight, Math.max(fullHeight, halfHeight + 1)],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  return (
    <Animated.View
      style={[
        styles.panel,
        {
          height: panelHeight,
          paddingTop,
          borderTopLeftRadius: radius,
          borderTopRightRadius: radius,
        },
      ]}
    >
      {/* 반만 올라와 있으면 어디를 끌어도 시트가 움직이고, 끝까지 올라오면 손잡이 줄과 본문 맨 위에서 반 높이로 내립니다. */}
      <View style={styles.body} {...(!isFull && panResponder.panHandlers)}>
        <View {...(isFull && panResponder.panHandlers)}>
          <View style={styles.handleArea}>
            <Animated.View
              style={[styles.handle, { opacity: handleOpacity }]}
            />
          </View>
          <PressableScale
            feedback="fade"
            accessibilityRole="button"
            accessibilityLabel="뒤로 가기"
            containerStyle={styles.back}
            hitSlop={Spacing.sm}
            onPress={close}
          >
            <ChevronLeft size={FontSize.lg} color={Colors.textSecondary} />
          </PressableScale>
        </View>
        {/* 다른 장소를 열면 입력하던 값과 스크롤을 비웁니다. */}
        <PlaceDetailContent
          key={request.placeId}
          {...request}
          isInSheet
          isScrollEnabled={isFull}
          scrollGesture={scrollGesture}
          onScrollOffsetChange={offset => tracker.setScrollY(offset)}
          onClose={onClose}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  body: { flex: 1 },
  handleArea: { alignItems: 'center', paddingTop: Spacing.sm },
  handle: {
    width: 40,
    height: 4,
    borderRadius: Radius.pill,
    backgroundColor: Colors.stroke,
  },
  back: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
});
