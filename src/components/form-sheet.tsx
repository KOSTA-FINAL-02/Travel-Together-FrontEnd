import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { BottomSheet } from '@/components/bottom-sheet';
import { Button } from '@/components/button';
import { Colors, FontSize, Spacing } from '@/constants/theme';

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
    <BottomSheet
      onClose={onClose}
      header={() => (
        <View style={styles.titleRow}>
          <AppText accessibilityRole="header" style={styles.title}>
            {title}
          </AppText>
          {subtitle !== null && (
            <AppText style={styles.subtitle}>{subtitle}</AppText>
          )}
        </View>
      )}
    >
      {close => (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={styles.scroll}
          contentContainerStyle={styles.content}
        >
          {children}
          <View style={styles.buttons}>
            <View style={styles.cancel}>
              <Button
                title="취소"
                variant="secondary"
                size="lg"
                onPress={close}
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
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, gap: Spacing.lg },
  scroll: { flexShrink: 1 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.sm,
    paddingTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  title: { fontSize: FontSize.lg, fontWeight: '600', color: Colors.black },
  subtitle: { fontSize: FontSize.xs, color: Colors.textSecondary },
  buttons: { flexDirection: 'row', gap: Spacing.sm },
  cancel: { flex: 1 },
  submit: { flex: 2 },
});
