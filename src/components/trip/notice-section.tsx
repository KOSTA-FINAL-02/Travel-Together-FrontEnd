import type { Href } from 'expo-router';
import { BellDot, ChevronDown, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import { useLoginGuard } from '@/hooks/use-login-guard';

type Notice = {
  id: string;
  title: string;
  description: string;
  href: Href;
};

type NoticeSectionProps = {
  notices: Notice[];
};

/** 홈의 알림 목록. 제목 줄을 누르면 접고 펼칩니다. */
export function NoticeSection({ notices }: NoticeSectionProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const pushWithLogin = useLoginGuard();
  const Chevron = isExpanded ? ChevronDown : ChevronRight;

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isExpanded }}
        hitSlop={Spacing.sm}
        onPress={() => setIsExpanded(previous => !previous)}
        style={styles.header}
      >
        <View style={styles.heading}>
          <BellDot size={16} color={Colors.text} />
          <AppText style={styles.headingText}>알림</AppText>
        </View>
        <Chevron size={16} color={Colors.textSecondary} />
      </Pressable>

      {isExpanded &&
        notices.map(notice => (
          <Pressable
            key={notice.id}
            accessibilityRole="link"
            onPress={() => pushWithLogin(notice.href)}
          >
            {({ pressed }) => (
              <View style={[styles.card, pressed && styles.pressed]}>
                <AppText style={styles.message}>
                  <AppText style={styles.strong}>{notice.title}</AppText>
                  {notice.description}
                </AppText>
              </View>
            )}
          </Pressable>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.sm },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.sm,
  },
  heading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  headingText: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: Colors.text,
  },
  card: {
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.highlight,
    boxShadow: Shadow.card,
  },
  pressed: { opacity: 0.6 },
  message: {
    fontSize: FontSize.title,
    lineHeight: 21,
    fontWeight: '500',
    color: Colors.text,
  },
  strong: { fontWeight: '700' },
});
