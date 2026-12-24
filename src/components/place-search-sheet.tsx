import { type ReactNode, useEffect, useState } from 'react';
import { Animated, PanResponder, StyleSheet, View } from 'react-native';

import { Colors, Radius, Shadow, Spacing } from '@/constants/theme';

/** 접었을 때 보이는 높이 (손잡이 + 제목 줄). 버튼이 있는 제목 줄(PanelHeader)까지 다 보입니다. */
export const PEEK_HEIGHT = 68;
/** 접힌 위치에서 이 거리(px) 안으로 내려오면 아래 내용을 흐려 안 보이게 합니다. */
const FADE_DISTANCE = 80;
/** 이 속도(px/ms)보다 빠르게 밀면 거리와 상관없이 그 방향으로 갑니다. */
const FLING_VELOCITY = 0.5;
/** 손가락이 이만큼 움직여야 끌기로 봅니다. 탭과 구분합니다. */
const DRAG_THRESHOLD = 4;

/** 끌기 중에 필요한 최신 값(현재 위치, 접힌 위치, 알림 함수)을 들고 있습니다. */
class SheetTracker {
  collapsedOffset = 0;
  private y: number;
  private startY = 0;
  private onExpandedChange: (isExpanded: boolean) => void = () => {};

  constructor(y: number) {
    this.y = y;
  }

  update(
    collapsedOffset: number,
    onExpandedChange: (isExpanded: boolean) => void,
  ) {
    this.collapsedOffset = collapsedOffset;
    this.onExpandedChange = onExpandedChange;
  }

  setY(y: number) {
    this.y = y;
  }

  startDrag() {
    this.startY = this.y;
  }

  /** 끌기 시작 위치에서 dy 만큼 움직인 위치를 범위 안으로 맞춥니다. */
  clamp(dy: number) {
    return Math.min(Math.max(this.startY + dy, 0), this.collapsedOffset);
  }

  /** 놓은 속도가 빠르면 그 방향으로, 아니면 가까운 쪽으로 정합니다. */
  shouldExpand(velocityY: number) {
    if (Math.abs(velocityY) > FLING_VELOCITY) return velocityY < 0;
    return this.y < this.collapsedOffset / 2;
  }

  notify(isExpanded: boolean) {
    this.onExpandedChange(isExpanded);
  }
}

type PlaceSearchSheetProps = {
  /** 펼쳤을 때의 높이 (아래 가림 영역 포함) */
  expandedHeight: number;
  /** 아래쪽을 하단 탭 바 같은 것이 가리는 높이. 접어도 그만큼은 더 올라와 있습니다. */
  bottomInset: number;
  /** true 면 보이지 않게 둡니다(같은 자리에 장소 상세가 올라온 동안). 스크롤 위치는 그대로입니다. */
  isHidden?: boolean;
  /** 처음 그릴 때 false 면 접힌 채로 나타납니다. */
  isExpanded: boolean;
  onExpandedChange: (isExpanded: boolean) => void;
  /** 손잡이 아래의 제목 줄. 이 줄을 끌어서 올리고 내립니다. */
  header: ReactNode;
  /** 제목 줄 아래 내용(목록). 접으면 가려집니다. */
  children: ReactNode;
};

/**
 * 지도 위에 올라오는 바텀시트(지도 탭의 검색 결과, 일정 추가의 장소 목록, 코스 탭의 일정). 제목 줄을 아래로 끌면 접히고(제목 줄만 보임),
 * 위로 끌면 펼쳐집니다. 놓은 위치와 속도로 가까운 쪽에 붙습니다.
 */
export function PlaceSearchSheet({
  expandedHeight,
  bottomInset,
  isHidden = false,
  isExpanded,
  onExpandedChange,
  header,
  children,
}: PlaceSearchSheetProps) {
  const collapsedOffset = expandedHeight - PEEK_HEIGHT - bottomInset;
  // 0 이면 펼침, collapsedOffset 이면 접힘. 접힌 채로 시작하면 내려가는 모습 없이 처음부터 그 위치에 그립니다.
  const [initialY] = useState(isExpanded ? 0 : collapsedOffset);
  const [translateY] = useState(() => new Animated.Value(initialY));
  // 끌기 처리기는 한 번만 만들므로, 바뀌는 값은 이 객체에 넣어 최신을 읽습니다.
  const [tracker] = useState(() => new SheetTracker(initialY));

  useEffect(() => {
    tracker.update(collapsedOffset, onExpandedChange);
  }, [tracker, collapsedOffset, onExpandedChange]);

  useEffect(() => {
    const id = translateY.addListener(({ value }) => tracker.setY(value));
    return () => translateY.removeListener(id);
  }, [translateY, tracker]);

  // 밖에서 펼침 여부가 바뀌면(바깥 누르기, 새 검색) 그 위치로 움직입니다.
  useEffect(() => {
    Animated.spring(translateY, {
      toValue: isExpanded ? 0 : collapsedOffset,
      useNativeDriver: true,
      bounciness: 0,
    }).start();
  }, [isExpanded, collapsedOffset, translateY]);

  /** 끌기가 끝나면(놓거나 취소되면) 가까운 쪽에 붙이고 부모 상태를 맞춥니다. */
  function finishDrag(velocityY: number) {
    const shouldExpand = tracker.shouldExpand(velocityY);
    // 상태가 그대로여도 제자리로 돌아가도록 직접 움직입니다.
    Animated.spring(translateY, {
      toValue: shouldExpand ? 0 : tracker.collapsedOffset,
      useNativeDriver: true,
      bounciness: 0,
    }).start();
    tracker.notify(shouldExpand);
  }

  const [panResponder] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dy) > DRAG_THRESHOLD &&
        Math.abs(gesture.dy) > Math.abs(gesture.dx),
      onPanResponderGrant: () => tracker.startDrag(),
      onPanResponderMove: (_, gesture) =>
        translateY.setValue(tracker.clamp(gesture.dy)),
      onPanResponderRelease: (_, gesture) => finishDrag(gesture.vy),
      // 전화가 오거나 다른 화면이 제스처를 가져가 끌기가 취소돼도 중간에 멈춰 있지 않게 합니다.
      onPanResponderTerminate: (_, gesture) => finishDrag(gesture.vy),
    }),
  );

  // 접으면 제목 줄만 남깁니다. 하단 가림 영역에 목록이 잘린 채 비치지 않게 합니다.
  const contentOpacity = translateY.interpolate({
    inputRange: [collapsedOffset - FADE_DISTANCE, collapsedOffset],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  return (
    <Animated.View
      style={[
        styles.sheet,
        { height: expandedHeight, transform: [{ translateY }] },
        isHidden && styles.hidden,
      ]}
      pointerEvents={isHidden ? 'none' : 'auto'}
    >
      <View {...panResponder.panHandlers}>
        <View style={styles.handleArea}>
          <View style={styles.handle} />
        </View>
        {header}
      </View>
      {/* 목록 끝이 가려지지 않게 가려지는 만큼 비웁니다. */}
      <Animated.View
        style={[
          styles.content,
          { paddingBottom: bottomInset, opacity: contentOpacity },
        ]}
        // 안 보이는 동안에는 눌리지 않게 합니다.
        pointerEvents={isExpanded ? 'auto' : 'none'}
      >
        {children}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  hidden: { opacity: 0 },
  content: { flex: 1 },
  handleArea: { alignItems: 'center', paddingTop: Spacing.sm },
  handle: {
    width: 40,
    height: 4,
    borderRadius: Radius.pill,
    backgroundColor: Colors.stroke,
  },
});
