import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { KeyboardFill } from '@/components/keyboard-fill';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type FormSheetProps = {
  title: string;
  subtitle?: string | null;
  submitTitle: string;
  canSubmit: boolean;
  onSubmit: () => void;
  onClose: () => void;
  children: ReactNode;
};

/** 하단 창 틀: 제목, 내용, 취소·확인 버튼. 열 때만 렌더링합니다. */
export function FormSheet({
  title,
  subtitle = null,
  submitTitle,
  canSubmit,
  onSubmit,
  onClose,
  children,
}: FormSheetProps) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.container} behavior="padding">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="닫기"
          style={styles.backdrop}
          onPress={onClose}
        />
        <SafeAreaView style={styles.sheet} edges={['bottom']}>
          <KeyboardFill />
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
          >
            <View style={styles.titleRow}>
              <AppText accessibilityRole="header" style={styles.title}>
                {title}
              </AppText>
              {subtitle !== null && (
                <AppText style={styles.subtitle}>{subtitle}</AppText>
              )}
            </View>
            {children}
            <View style={styles.buttons}>
              <View style={styles.cancel}>
                <Button
                  title="취소"
                  variant="secondary"
                  size="lg"
                  onPress={onClose}
                />
              </View>
              <View style={styles.submit}>
                <Button
                  title={submitTitle}
                  size="lg"
                  disabled={!canSubmit}
                  onPress={onSubmit}
                />
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'flex-end' },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.black,
    opacity: 0.3,
  },
  sheet: {
    maxHeight: '85%',
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.sm,
    borderTopRightRadius: Radius.sm,
  },
  content: { padding: Spacing.md, gap: Spacing.lg },
  titleRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.sm },
  title: { fontSize: FontSize.lg, fontWeight: '600', color: Colors.black },
  subtitle: { fontSize: FontSize.xs, color: Colors.textSecondary },
  buttons: { flexDirection: 'row', gap: Spacing.sm },
  cancel: { flex: 1 },
  submit: { flex: 2 },
});
