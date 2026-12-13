import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';

const AVATAR = require('@/assets/images/home/member-avatar.png');
const ROUTE_ARROW = require('@/assets/images/home/trip-route-arrow.svg');

type TripDate = { date: string; weekday: string };

type UpcomingTripCardProps = {
  tripId: string;
  tripName: string;
  dDay: number;
  start: TripDate;
  end: TripDate;
  memberCount: number;
};

export function UpcomingTripCard({
  tripId,
  tripName,
  dDay,
  start,
  end,
  memberCount,
}: UpcomingTripCardProps) {
  // 카드 어디를 눌러도 해당 여행으로 갑니다.
  return (
    <Link
      href={{ pathname: '/trips/[tripId]/course', params: { tripId } }}
      asChild
    >
      <Pressable accessibilityRole="link">
        {({ pressed }) => (
          <View style={[styles.container, pressed && styles.pressed]}>
            <View style={styles.summary}>
              <View style={styles.row}>
                <AppText style={styles.name}>{tripName}</AppText>
                <AppText style={styles.name}>D-{dDay}</AppText>
              </View>
              <View style={styles.row}>
                <View style={styles.startColumn}>
                  <AppText style={styles.dateLabel}>출발</AppText>
                  <AppText style={styles.date}>{start.date}</AppText>
                  <AppText style={styles.weekday}>{start.weekday}</AppText>
                </View>
                <Image source={ROUTE_ARROW} style={styles.arrow} />
                <View style={styles.endColumn}>
                  <AppText style={styles.dateLabel}>도착</AppText>
                  <AppText style={styles.date}>{end.date}</AppText>
                  <AppText style={styles.weekday}>{end.weekday}</AppText>
                </View>
              </View>
            </View>

            <View style={styles.footer}>
              <View
                style={styles.members}
                accessible
                accessibilityLabel={`참여 인원 ${memberCount}명`}
              >
                {Array.from({ length: memberCount }, (_, index) => (
                  <Image
                    key={index}
                    source={AVATAR}
                    style={[styles.avatar, index > 0 && styles.overlapped]}
                  />
                ))}
              </View>
              <AppText style={styles.link}>코스 보기</AppText>
            </View>
          </View>
        )}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.xs },
  pressed: { opacity: 0.6 },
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xs,
    borderTopRightRadius: Radius.xs,
    borderBottomLeftRadius: Radius.lg,
    borderBottomRightRadius: Radius.lg,
    boxShadow: Shadow.card,
  },
  members: { flexDirection: 'row' },
  avatar: { width: 35, height: 35 },
  overlapped: { marginLeft: -10 },
  link: { fontSize: FontSize.body, color: Colors.brand },
});
