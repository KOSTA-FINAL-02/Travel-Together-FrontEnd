import { X } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { BottomSheet } from '@/components/bottom-sheet';
import { Button } from '@/components/button';
import { PressableScale } from '@/components/pressable-scale';
import type { Terms } from '@/constants/terms';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type TermsSheetProps = {
  terms: Terms;
  /** 없으면 동의 버튼 없이 읽기만 합니다. */
  onAgree?: () => void;
  onClose: () => void;
};

/** 약관 전문을 보여주는 하단 창. 열 때만 렌더링합니다. */
export function TermsSheet({ terms, onAgree, onClose }: TermsSheetProps) {
  return (
    <BottomSheet
      onClose={onClose}
      header={close => (
        <View style={styles.header}>
          <AppText accessibilityRole="header" style={styles.title}>
            {terms.title}
          </AppText>
          <PressableScale
            feedback="fade"
            accessibilityRole="button"
            accessibilityLabel="약관 닫기"
            hitSlop={Spacing.sm}
            onPress={close}
          >
            <X color={Colors.textStrong} size={22} />
          </PressableScale>
        </View>
      )}
    >
      {() => (
        <>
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

          {onAgree && (
            <View style={styles.footer}>
              <Button size="lg" title="동의하기" onPress={onAgree} />
            </View>
          )}
        </>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
    paddingHorizontal: Spacing.md,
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
