import { X } from 'lucide-react-native';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import type { Terms } from '@/constants/terms';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type TermsSheetProps = {
  terms: Terms;
  onAgree: () => void;
  onClose: () => void;
};

/** 약관 전문을 보여주는 하단 창. 열 때만 렌더링합니다. */
export function TermsSheet({ terms, onAgree, onClose }: TermsSheetProps) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.container}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="닫기"
          style={styles.backdrop}
          onPress={onClose}
        />
        <SafeAreaView style={styles.sheet} edges={['bottom']}>
          <View style={styles.header}>
            <AppText accessibilityRole="header" style={styles.title}>
              {terms.title}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="약관 닫기"
              hitSlop={Spacing.sm}
              onPress={onClose}
            >
              <X color={Colors.textStrong} size={22} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}
          >
            {terms.sections.map((section, sectionIndex) => (
              <View key={sectionIndex} style={styles.section}>
                {section.title !== null && (
                  <AppText style={styles.sectionTitle}>{section.title}</AppText>
                )}
                {section.items.map((item, itemIndex) =>
                  typeof item === 'string' ? (
                    <AppText key={itemIndex} style={styles.text}>
                      {item}
                    </AppText>
                  ) : (
                    <View key={itemIndex} style={styles.row}>
                      <AppText style={styles.rowLabel}>{item.label}</AppText>
                      <AppText style={styles.text}>{item.text}</AppText>
                    </View>
                  ),
                )}
              </View>
            ))}
          </ScrollView>

          <View style={styles.footer}>
            <Button size="lg" title="동의하기" onPress={onAgree} />
          </View>
        </SafeAreaView>
      </View>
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
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  title: {
    flexShrink: 1,
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.textStrong,
  },
  scroll: { flexShrink: 1 },
  content: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    gap: Spacing.lg,
  },
  section: { gap: Spacing.sm },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.textStrong,
  },
  text: {
    fontSize: FontSize.body,
    lineHeight: FontSize.body * 1.5,
    color: Colors.textLabel,
  },
  row: {
    gap: Spacing.xs,
    padding: Spacing.sm + Spacing.xs,
    borderRadius: Radius.sm,
    backgroundColor: Colors.background,
  },
  rowLabel: {
    fontSize: FontSize.body,
    fontWeight: '600',
    color: Colors.textStrong,
  },
  footer: {
    padding: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.stroke,
  },
});
