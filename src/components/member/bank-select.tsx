import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { AppText } from '@/components/app-text';
import { BANKS } from '@/constants/bank';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';

type BankSelectProps = {
  bankCode: string | null;
  onSelect: (bankCode: string) => void;
  /** 선택 상자 오른쪽에 놓는 계좌번호 입력칸 */
  children: ReactNode;
};

/** 은행 선택 상자. 누르면 상자 아래에 목록이 다른 내용 위로 뜹니다. */
export function BankSelect({ bankCode, onSelect, children }: BankSelectProps) {
  // 목록이 뜬 위치. 닫혀 있으면 null 입니다.
  const [position, setPosition] = useState<{
    left: number;
    top: number;
  } | null>(null);
  const boxRef = useRef<ComponentRef<typeof View>>(null);
  const bankLabel = BANKS.find(bank => bank.code === bankCode)?.label;
  const isOpen = position !== null;
  const Chevron = isOpen ? ChevronUp : ChevronDown;

  function open() {
    boxRef.current?.measureInWindow((x, y, _width, height) =>
      setPosition({ left: x, top: y + height + Spacing.xs }),
    );
  }

  function handleOpen() {
    if (!Keyboard.isVisible()) {
      open();
      return;
    }
    // 키보드가 내려가면 화면이 움직일 수 있어, 다 내려간 뒤에 위치를 잽니다.
    const subscription = Keyboard.addListener('keyboardDidHide', () => {
      subscription.remove();
      open();
    });
    Keyboard.dismiss();
  }

  function handleClose() {
    setPosition(null);
  }

  function handleSelect(code: string) {
    onSelect(code);
    handleClose();
  }

  return (
    <View style={styles.row}>
      <View ref={boxRef} collapsable={false}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`은행 선택, ${bankLabel ?? '선택 안 함'}`}
          accessibilityState={{ expanded: isOpen }}
          onPress={handleOpen}
        >
          <View style={styles.box}>
            <AppText
              style={[styles.text, !bankLabel && styles.hint]}
              numberOfLines={1}
            >
              {bankLabel ?? '은행 선택'}
            </AppText>
            <Chevron color={Colors.textSecondary} size={16} />
          </View>
        </Pressable>
      </View>
      <View style={styles.side}>{children}</View>
      {position !== null ? (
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
          <ScrollView style={[styles.list, position]}>
            {BANKS.map(bank => (
              <Pressable
                key={bank.code}
                accessibilityRole="button"
                accessibilityState={{ selected: bank.code === bankCode }}
                onPress={() => handleSelect(bank.code)}
              >
                <View style={styles.option}>
                  <AppText
                    style={[
                      styles.text,
                      bank.code === bankCode && styles.selected,
                    ]}
                  >
                    {bank.label}
                  </AppText>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </Modal>
      ) : null}
    </View>
  );
}

// 펼친 목록도 선택 상자와 같은 너비입니다.
const BOX_WIDTH = 125;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.sm },
  box: {
    width: BOX_WIDTH,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm + Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.stroke,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
  },
  side: { flex: 1 },
  text: { flexShrink: 1, fontSize: FontSize.md, color: Colors.text },
  hint: { color: Colors.textHint },
  list: {
    position: 'absolute',
    width: BOX_WIDTH,
    maxHeight: 200,
    borderWidth: 1,
    borderColor: Colors.stroke,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  option: {
    minHeight: 40,
    justifyContent: 'center',
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm + Spacing.xs,
  },
  selected: { fontWeight: '700', color: Colors.blue },
});
