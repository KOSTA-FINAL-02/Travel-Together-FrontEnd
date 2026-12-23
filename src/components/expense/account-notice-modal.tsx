import { X } from 'lucide-react-native';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';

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
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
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
            <X color={Colors.textSecondary} size={20} />
          </Pressable>
          <View style={styles.badgeOuter}>
            <View style={styles.badge}>
              <AppText style={styles.badgeText}>!</AppText>
            </View>
          </View>
          <View style={styles.body}>
            <AppText accessibilityRole="header" style={styles.title}>
              계좌 등록이 되어있지 않습니다{'\n'}등록을 해주세요
            </AppText>
            <AppText style={styles.message}>
              계좌를 등록하시면 정산 서비스를{'\n'}편리하게 이용할 수 있어요.
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            style={styles.confirmWrapper}
            onPress={onConfirm}
          >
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
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.black,
    opacity: 0.45,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  close: {
    position: 'absolute',
    top: Spacing.md,
    right: Spacing.md,
    padding: Spacing.xs,
  },
  badgeOuter: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
    backgroundColor: Colors.lightBlue,
  },
  badge: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
    backgroundColor: Colors.blue,
  },
  badgeText: {
    fontSize: FontSize.xl,
    fontWeight: '800',
    color: Colors.surface,
    lineHeight: 28,
  },
  body: {
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.textStrong,
    textAlign: 'center',
    lineHeight: 26,
  },
  message: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  confirmWrapper: { width: '100%' },
  confirm: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    backgroundColor: Colors.main,
  },
  pressed: { opacity: 0.7 },
  confirmText: {
    fontSize: FontSize.title,
    fontWeight: '700',
    color: Colors.surface,
  },
});
