import { BellDot, ChevronDown, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import { useLoginGuard } from '@/hooks/use-login-guard';
import {
  getNotificationHref,
  useReadNotification,
  useUnreadNotifications,
} from '@/hooks/use-notification';
import type { NotificationItem } from '@/types/notification';

/**
 * 홈의 안 읽은 알림 목록. 제목 줄을 누르면 접고 펼칩니다.
 * 받는 중이거나 안 읽은 알림이 없으면 아무것도 그리지 않습니다.
 */
export function NoticeSection() {
  const { data, isError, refetch, isRefetching } = useUnreadNotifications();
  const { mutate: readNotification } = useReadNotification();
  const [isExpanded, setIsExpanded] = useState(true);
  const pushWithLogin = useLoginGuard();
  const notices = data ?? [];
  // 받아 둔 목록이 있으면 다시 받기에 실패해도 그대로 보여 줍니다.
  const hasError = isError && data === undefined;

  if (notices.length === 0 && !hasError) return null;

  const handlePress = (notice: NotificationItem) => {
    readNotification(notice.notification_id);
    pushWithLogin(
      getNotificationHref(notice.notification_type, notice.trip_id),
    );
  };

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

      {isExpanded && hasError ? (
        <View style={styles.error}>
          <AppText accessibilityRole="alert" style={styles.errorText}>
            알림을 불러오지 못했어요.
          </AppText>
          <Button
            title={isRefetching ? '다시 불러오는 중...' : '다시 불러오기'}
            variant="secondary"
            disabled={isRefetching}
            onPress={() => void refetch()}
          />
        </View>
      ) : null}

      {isExpanded &&
        notices.map(notice => (
          <Pressable
            key={notice.notification_id}
            accessibilityRole="link"
            onPress={() => handlePress(notice)}
          >
            {({ pressed }) => (
              <View style={[styles.card, pressed && styles.pressed]}>
                <AppText style={styles.message}>
                  <AppText style={styles.strong}>{notice.trip_name}</AppText>
                  {'\n'}
                  {notice.content}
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
  error: { gap: Spacing.sm },
  errorText: {
    fontSize: FontSize.body,
    color: Colors.errorText,
    textAlign: 'center',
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
