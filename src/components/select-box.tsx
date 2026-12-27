import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { type ComponentRef, useRef, useState } from 'react';
import {
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { PressableScale } from '@/components/pressable-scale';
import {
  Colors,
  FontSize,
  Motion,
  Radius,
  Shadow,
  Spacing,
} from '@/constants/theme';

export type SelectOption<T extends string | number> = {
  value: T;
  label: string;
};

type SelectBoxProps<T extends string | number> = {
  /** 무엇을 고르는 상자인지. 고르기 전에는 상자 안에 보입니다. */
  label: string;
  options: SelectOption<T>[];
  /** 고른 값. 고르지 않았으면 null */
  value: T | null;
  isDisabled?: boolean;
  onSelect: (value: T) => void;
};

/**
 * 선택 상자(웹의 select). 누르면 상자 아래에 같은 너비의 목록이 다른 내용 위로 뜹니다.
 * 너비는 놓인 자리를 채웁니다. 키보드가 떠 있으면 먼저 내립니다.
 */
export function SelectBox<T extends string | number>({
  label,
  options,
  value,
  isDisabled = false,
  onSelect,
}: SelectBoxProps<T>) {
  // 목록이 뜬 위치. 닫혀 있으면 null 입니다.
  const [position, setPosition] = useState<{
    left: number;
    top: number;
    width: number;
  } | null>(null);
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const boxRef = useRef<ComponentRef<typeof View>>(null);
  const selectedLabel = options.find(option => option.value === value)?.label;
  const isOpen = position !== null;
  const Chevron = isOpen ? ChevronUp : ChevronDown;

  function handleOpen() {
    if (!Keyboard.isVisible()) {
      openList();
      return;
    }
    // 키보드가 내려가며 상자가 움직이므로, 다 내려간 뒤에 위치를 재서 엽니다.
    const subscription = Keyboard.addListener('keyboardDidHide', () => {
      subscription.remove();
      requestAnimationFrame(openList);
    });
    Keyboard.dismiss();
  }

  function openList() {
    boxRef.current?.measureInWindow((x, y, width, height) => {
      const listHeight = Math.min(
        options.length * OPTION_HEIGHT,
        LIST_MAX_HEIGHT,
      );
      // 아래 공간이 모자라면 화면 안에 들어오도록 그만큼 올립니다.
      const lowestTop = windowHeight - insets.bottom - listHeight;
      const top = Math.min(y + height + Spacing.xs, lowestTop);
      setPosition({ left: x, top, width });
    });
  }

  function handleClose() {
    setPosition(null);
  }

  function handleSelect(next: T) {
    onSelect(next);
    handleClose();
  }

  return (
    <>
      <View ref={boxRef} collapsable={false}>
        <PressableScale
          feedback="fade"
          accessibilityRole="button"
          accessibilityLabel={`${label}, ${selectedLabel ?? '선택 안 함'}`}
          accessibilityState={{ expanded: isOpen, disabled: isDisabled }}
          disabled={isDisabled}
          onPress={handleOpen}
        >
          <View style={[styles.box, isDisabled && styles.disabled]}>
            <AppText
              style={[
                styles.text,
                selectedLabel === undefined && styles.placeholder,
              ]}
              numberOfLines={1}
            >
              {selectedLabel ?? label}
            </AppText>
            <Chevron color={Colors.textSecondary} size={16} />
          </View>
        </PressableScale>
      </View>
      {position !== null && (
        <Modal
          transparent
          statusBarTranslucent
          navigationBarTranslucent
          onRequestClose={handleClose}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="닫기"
            style={StyleSheet.absoluteFill}
            onPress={handleClose}
          />
          <Animated.ScrollView
            entering={FadeIn.duration(Motion.fast).reduceMotion(
              ReduceMotion.Never,
            )}
            style={[styles.list, position]}
          >
            {options.map(option => {
              const isSelected = option.value === value;
              return (
                <PressableScale
                  feedback="fade"
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => handleSelect(option.value)}
                >
                  <View style={styles.option}>
                    <AppText
                      style={[styles.text, isSelected && styles.selectedText]}
                    >
                      {option.label}
                    </AppText>
                  </View>
                </PressableScale>
              );
            })}
          </Animated.ScrollView>
        </Modal>
      )}
    </>
  );
}

const OPTION_HEIGHT = 44;
/** 목록이 이보다 길면 스크롤합니다. 다음 줄이 반쯤 보여 더 있다는 것을 알 수 있습니다. */
const LIST_MAX_HEIGHT = OPTION_HEIGHT * 5.5;

const styles = StyleSheet.create({
  box: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm + Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.stroke,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  disabled: { opacity: 0.4 },
  text: { flexShrink: 1, fontSize: FontSize.md, color: Colors.text },
  placeholder: { color: Colors.textHint },
  list: {
    position: 'absolute',
    maxHeight: LIST_MAX_HEIGHT,
    borderWidth: 1,
    borderColor: Colors.stroke,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  option: {
    minHeight: OPTION_HEIGHT,
    justifyContent: 'center',
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm + Spacing.xs,
  },
  selectedText: { fontWeight: '700', color: Colors.blue },
});
