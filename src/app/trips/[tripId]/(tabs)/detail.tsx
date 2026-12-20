import { Link, useLocalSearchParams } from 'expo-router';
import { CalendarDays, Pencil, Plus, Vote } from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { RenameTripSheet } from '@/components/trip/rename-trip-sheet';
import { getTripSchedule } from '@/components/trip/trip-schedule';
import { InviteTripSheet } from '@/components/trip/invite-trip-sheet';
import { MemberAvatar } from '@/components/trip/member-avatar';
import { TripSummaryCard } from '@/components/trip/trip-summary-card';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import { useTrip } from '@/hooks/use-trip';
import { useAuthStore } from '@/stores/auth-store';

const MENUS = [
  { label: '날짜', Icon: CalendarDays, pathname: '/trips/[tripId]/dates' },
  { label: '투표', Icon: Vote, pathname: '/trips/[tripId]/votes' },
] as const;

export default function TripDetailScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { data: trip, isPending, isError, error, refetch } = useTrip(tripId);
  const [isInviting, setIsInviting] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const memberId = useAuthStore(state => state.memberId);

  if (isPending) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.textSecondary} />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.center}>
        <AppText style={styles.guide}>{error.message}</AppText>
        <Button
          title="다시 시도"
          variant="secondary"
          onPress={() => refetch()}
        />
      </View>
    );
  }

  const isHost = trip.trip_members.some(
    member => member.member_id === memberId && member.role === 'HOST',
  );
  // 구성원 목록은 내가 맨 위에 옵니다.
  const members = [
    ...trip.trip_members.filter(member => member.member_id === memberId),
    ...trip.trip_members.filter(member => member.member_id !== memberId),
  ];
  const inviteCode = trip.invitation_code;

  // TODO: 구성원·알림·모임 나가기는 관련 API 가 생기면 추가합니다.
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <TripSummaryCard
        tripName={trip.trip_name}
        {...getTripSchedule(trip.start_date, trip.end_date)}
      >
        <View style={styles.members}>
          {members.map(member => (
            <View key={member.member_id} style={styles.member}>
              <MemberAvatar
                memberId={member.member_id}
                nickname={member.nickname}
              />
              <AppText style={styles.label}>
                {member.nickname}
                {member.member_id === memberId ? ' (나)' : ''}
              </AppText>
            </View>
          ))}
        </View>
        {/* 여행 이름은 방장만 고칠 수 있습니다. */}
        {isHost ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setIsRenaming(true)}
          >
            {({ pressed }) => (
              <View style={[styles.edit, pressed && styles.pressed]}>
                <View style={styles.inviteIcon}>
                  <Pencil size={16} color={Colors.main} />
                </View>
                <AppText style={styles.label}>여행 이름 수정</AppText>
              </View>
            )}
          </Pressable>
        ) : null}
        {/* 초대 코드는 방장에게만 내려오므로 방장만 초대할 수 있습니다. */}
        {inviteCode ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setIsInviting(true)}
          >
            {({ pressed }) => (
              <View style={[styles.invite, pressed && styles.pressed]}>
                <View style={styles.inviteIcon}>
                  <Plus size={16} color={Colors.main} />
                </View>
                <AppText style={styles.label}>초대하기</AppText>
              </View>
            )}
          </Pressable>
        ) : null}
      </TripSummaryCard>

      <View style={styles.menus}>
        {MENUS.map(({ label, Icon, pathname }) => (
          <View key={label} style={styles.menu}>
            <Link href={{ pathname, params: { tripId } }} asChild>
              <Pressable accessibilityRole="link">
                {({ pressed }) => (
                  <View style={[styles.tile, pressed && styles.pressed]}>
                    <Icon size={20} color={Colors.text} />
                    <AppText style={styles.label}>{label}</AppText>
                  </View>
                )}
              </Pressable>
            </Link>
          </View>
        ))}
      </View>

      {inviteCode && isInviting && (
        <InviteTripSheet
          tripName={trip.trip_name}
          inviteCode={inviteCode}
          onClose={() => setIsInviting(false)}
        />
      )}

      {isHost && isRenaming && (
        <RenameTripSheet
          tripId={tripId}
          initialName={trip.trip_name}
          onClose={() => setIsRenaming(false)}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.md, gap: Spacing.lg },
  center: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.md,
    gap: Spacing.sm,
    backgroundColor: Colors.background,
  },
  guide: {
    textAlign: 'center',
    fontSize: FontSize.body,
    color: Colors.textSecondary,
  },
  members: { gap: Spacing.sm + Spacing.xs, marginBottom: Spacing.md },
  member: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  edit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  invite: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  inviteIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
    borderWidth: 2,
    borderColor: Colors.borderLight,
  },
  label: { fontSize: FontSize.body, fontWeight: '600', color: Colors.text },
  error: {
    marginTop: Spacing.sm,
    fontSize: FontSize.sm,
    color: Colors.danger,
  },
  menus: { flexDirection: 'row', gap: Spacing.md },
  menu: { flex: 1 },
  tile: {
    minHeight: 60,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  pressed: { opacity: 0.6 },
});
