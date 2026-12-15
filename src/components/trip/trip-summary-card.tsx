import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';

const ROUTE_ARROW = require('@/assets/images/home/trip-route-arrow.svg');

type TripDate = { date: string; weekday: string };

type TripSummaryCardProps = {
  tripName: string;
  /** 날짜를 정하기 전에는 비워 둡니다. */
  dDay?: number;
  start?: TripDate;
  end?: TripDate;
  /** 카드 아래 흰 영역 */
  children: ReactNode;
};

export function TripSummaryCard({
  tripName,
  dDay,
  start,
  end,
  children,
}: TripSummaryCardProps) {
  return (
    <View style={styles.container}>
      <View style={styles.summary}>
        <View style={styles.row}>
          <AppText style={styles.name}>{tripName}</AppText>
          {dDay !== undefined && (
            <AppText style={styles.name}>D-{dDay}</AppText>
          )}
        </View>
        <View style={styles.row}>
          <View style={styles.startColumn}>
            <AppText style={styles.dateLabel}>출발</AppText>
            <AppText style={styles.date}>{start?.date ?? '미정'}</AppText>
            <AppText style={styles.weekday}>{start?.weekday}</AppText>
          </View>
          <Image source={ROUTE_ARROW} style={styles.arrow} />
          <View style={styles.endColumn}>
            <AppText style={styles.dateLabel}>도착</AppText>
            <AppText style={styles.date}>{end?.date ?? '미정'}</AppText>
            <AppText style={styles.weekday}>{end?.weekday}</AppText>
          </View>
        </View>
      </View>
      <View style={styles.footer}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.xs },
  summary: {
    padding: Spacing.md,
    gap: Spacing.md,
    backgroundColor: Colors.main,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    borderBottomLeftRadius: Radius.xs,
    borderBottomRightRadius: Radius.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  name: {
    flexShrink: 1,
    fontSize: FontSize.body,
    fontWeight: '600',
    color: Colors.surface,
  },
  startColumn: { gap: Spacing.xs },
  endColumn: { gap: Spacing.xs, alignItems: 'flex-end' },
  dateLabel: { fontSize: FontSize.xs, color: Colors.surface },
  date: {
    fontSize: FontSize.display,
    fontWeight: '700',
    color: Colors.surface,
  },
  weekday: { fontSize: FontSize.sm, color: Colors.surface },
  arrow: { width: 96, height: 24 },
  footer: {
    padding: Spacing.md,
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xs,
    borderTopRightRadius: Radius.xs,
    borderBottomLeftRadius: Radius.lg,
    borderBottomRightRadius: Radius.lg,
    boxShadow: Shadow.card,
  },
});
