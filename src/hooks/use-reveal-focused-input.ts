import { useEffect, useEffectEvent, useRef } from 'react';
import {
  Keyboard,
  Platform,
  type FocusEvent,
  type HostInstance,
  type LayoutChangeEvent,
  type ScrollEvent,
  type ScrollViewInstance,
} from 'react-native';

/** 키보드가 열린 뒤 화면 높이가 다 줄어들 때까지 기다리는 시간 */
const SETTLE_DELAY_MS = 100;

/** 바로 아래 칸(라벨, 에러 문구 포함)이 차지하는 자리. 입력 칸 높이의 배수입니다. */
const NEXT_INPUT_RATIO = 2.5;

/**
 * 누른 입력 칸이나 바로 아래 칸이 가려질 때만, 누른 칸을 보이는 영역의 가운데로 스크롤합니다.
 * KeyboardAvoidingView 안의 ScrollView 에 scrollProps 를, 스크롤 내용을 감싼
 * View 에 contentRef 를, 입력 칸마다 handleFocus 를 연결합니다.
 */
export function useRevealFocusedInput() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const contentRef = useRef<HostInstance>(null);
  const inputRef = useRef<HostInstance | null>(null);
  const visibleHeightRef = useRef(0);
  const offsetRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  function scrollToInput() {
    if (inputRef.current === null || contentRef.current === null) return;
    inputRef.current.measureLayout(contentRef.current, (_x, y, _w, height) => {
      const top = y - offsetRef.current;
      const bottom = top + height + height * NEXT_INPUT_RATIO;
      if (top >= 0 && bottom <= visibleHeightRef.current) return;
      const center = y + height / 2 - visibleHeightRef.current / 2;
      scrollRef.current?.scrollTo({ y: Math.max(0, center), animated: true });
    });
  }

  /** 여러 번 불려도 마지막에 한 번만 스크롤해, 화면이 오르내리지 않게 합니다. */
  function scheduleScroll() {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(scrollToInput, SETTLE_DELAY_MS);
  }

  const handleKeyboardDidShow = useEffectEvent(scheduleScroll);

  useEffect(() => {
    const subscriptions = [
      // 키보드가 움직이기 시작하면 다 열린 뒤(keyboardDidShow)로 미룹니다. iOS 에만 있습니다.
      Keyboard.addListener('keyboardWillShow', () =>
        clearTimeout(timerRef.current),
      ),
      Keyboard.addListener('keyboardDidShow', () => handleKeyboardDidShow()),
    ];
    return () => {
      clearTimeout(timerRef.current);
      subscriptions.forEach(subscription => subscription.remove());
    };
  }, []);

  function handleFocus(event: FocusEvent) {
    const input = event.currentTarget;
    if (typeof input === 'number') return;
    inputRef.current = input;
    // 키보드가 닫혀 있으면 열린 뒤에 스크롤합니다. 웹은 키보드 이벤트가 없어 바로 합니다.
    if (Platform.OS === 'web' || Keyboard.isVisible()) scheduleScroll();
  }

  function handleLayout(event: LayoutChangeEvent) {
    visibleHeightRef.current = event.nativeEvent.layout.height;
    if (Platform.OS === 'web') scheduleScroll();
  }

  function handleScroll(event: ScrollEvent) {
    offsetRef.current = event.nativeEvent.contentOffset.y;
  }

  const scrollProps = {
    ref: scrollRef,
    onLayout: handleLayout,
    onScroll: handleScroll,
    scrollEventThrottle: 16,
    // Android 의 기본 스크롤과 겹치지 않게 끕니다.
    scrollsChildToFocus: false,
  };

  return { scrollProps, contentRef, handleFocus };
}
