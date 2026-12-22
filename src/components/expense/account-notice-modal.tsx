import { X } from 'lucide-react-native';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type AccountNoticeModalProps = {
  onClose: () => void;
  onConfirm: () => void;
};

/** 계좌를 등록하지 않았을 때의 안내 창. 열 때만 렌더링합니다. */
export function AccountNoticeModal({
  onClose,
  onConfirm,
}: AccountNoticeModalProps) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.backdrop} />
        <View accessibilityViewIsModal style={styles.card}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="닫기"
            hitSlop={Spacing.md}
            style={styles.close}
            onPress={onClose}
          >
            <X color={Colors.navy} size={24} />
          </Pressable>
          <View style={styles.header}>
            <View style={styles.badge}>
              <AppText style={styles.badgeText}>!</AppText>
            </View>
            <AppText accessibilityRole="header" style={styles.title}>
              계좌등록이 되어있지 않습니다{'\n'}등록을 해주세요
            </AppText>
          </View>
          <AppText style={styles.message}>
            계좌를 등록하시면 서비스를 이용할 수 있어요.
          </AppText>
          <Pressable accessibilityRole="button" onPress={onConfirm}>
            {({ pressed }) => (
              <View style={[styles.confirm, pressed && styles.pressed]}>
                <AppText style={styles.confirmText}>확인</AppText>
              </View>
            )}
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: Spacing.lg },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.black,
    opacity: 0.3,
  },
  card: {
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: Radius.card,
    backgroundColor: Colors.background,
  },
  close: { alignSelf: 'flex-end' },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  badge: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
    backgroundColor: Colors.blue,
  },
  badgeText: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.surface,
  },
  title: {
    flex: 1,
    fontSize: FontSize.title,
    fontWeight: '700',
    color: Colors.navy,
  },
  message: { fontSize: FontSize.body, color: Colors.textLabel },
  confirm: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.blue,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
  },
  pressed: { opacity: 0.6 },
  confirmText: {
    fontSize: FontSize.title,
    fontWeight: '700',
    color: Colors.blue,
  },
});
