import { X } from 'lucide-react-native';
import { Modal, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { PopInView } from '@/components/pop-in-view';
import { PressableScale } from '@/components/pressable-scale';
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
        <PopInView accessibilityViewIsModal style={styles.card}>
          <PressableScale
            feedback="fade"
            accessibilityRole="button"
            accessibilityLabel="닫기"
            hitSlop={Spacing.md}
            containerStyle={styles.close}
            onPress={onClose}
          >
            <X color={Colors.textSecondary} size={20} />
          </PressableScale>
          <View style={styles.badgeOuter}>
            <View style={styles.badge}>
              <AppText style={styles.badgeText}>!</AppText>
            </View>
          </View>
          <View style={styles.body}>
            <AppText accessibilityRole="header" style={styles.title}>
              아직 등록한 계좌가 없어요
            </AppText>
            <AppText style={styles.message}>
              계좌를 등록하면 정산할 때{'\n'}편하게 돈을 받을 수 있어요.
            </AppText>
          </View>
          <View style={styles.confirmWrapper}>
            <Button title="계좌 등록하기" size="lg" onPress={onConfirm} />
          </View>
        </PopInView>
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
    borderCurve: 'continuous',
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
});
