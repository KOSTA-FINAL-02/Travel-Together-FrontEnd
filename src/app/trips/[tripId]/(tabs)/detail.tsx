import { Link, router, useLocalSearchParams } from 'expo-router';
import {
  CalendarDays,
  Pencil,
  Plus,
  UserMinus,
  Vote,
} from 'lucide-react-native';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { RenameTripSheet } from '@/components/trip/rename-trip-sheet';
import { getTripSchedule } from '@/components/trip/trip-schedule';
import { InviteTripSheet } from '@/components/trip/invite-trip-sheet';
import { MemberAvatar } from '@/components/member-avatar';
import { TripSummaryCard } from '@/components/trip/trip-summary-card';
import { FadeInView } from '@/components/fade-in-view';
import { LoadingScreen } from '@/components/loading-screen';
import { Skeleton } from '@/components/skeleton';
import { PressableScale } from '@/components/pressable-scale';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import { ErrorCode } from '@/api/error-code';
import { ApiError } from '@/api/client';
import {
  isTripNotFound,
  useClearTripCache,
  useDeleteTrip,
  useKickTripMember,
  useLeaveTrip,
  useTrip,
} from '@/hooks/use-trip';
import { useAuthStore } from '@/stores/auth-store';

const MENUS = [
  { label: '날짜', Icon: CalendarDays, pathname: '/trips/[tripId]/dates' },
  { label: '투표', Icon: Vote, pathname: '/trips/[tripId]/votes' },
] as const;

export default function TripDetailScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { data: trip, isPending, isError, error, refetch } = useTrip(tripId);
  // 자리를 보여 준 뒤에만 내용이 서서히 나타납니다.
  const [wasLoading] = useState(isPending);
  const [isInviting, setIsInviting] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const memberId = useAuthStore(state => state.memberId);
  const { mutate: leaveTrip, isPending: isLeaving } = useLeaveTrip(tripId);
  const { mutate: deleteTrip, isPending: isDeleting } = useDeleteTrip(tripId);
  const clearTripCache = useClearTripCache(tripId);
  const { mutate: kickMember, isPending: isKicking } =
    useKickTripMember(tripId);

  if (isPending) {
    return (
      <LoadingScreen>
        <Skeleton style={styles.loadingSummary} />
        <Skeleton style={styles.loadingMembers} />
        <Skeleton style={styles.loadingMenu} />
      </LoadingScreen>
    );
  }

  // 삭제된 여행은 다시 시도해도 같으므로, 삭제에 성공했을 때처럼 홈으로 보내고 캐시를 지웁니다.
  if (isError && isTripNotFound(error)) {
    return (
      <View style={styles.center}>
        <AppText style={styles.guide}>삭제된 여행이에요.</AppText>
        <Button
          title="홈으로"
          variant="secondary"
          onPress={() => {
            router.dismissTo('/');
            clearTripCache();
          }}
        />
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

  /** 방장이 구성원을 내보내기 전에 한 번 확인합니다. */
  function handlePressKick(targetId: number, nickname: string) {
    Alert.alert('내보내기', `${nickname}님을 여행에서 내보낼까요?`, [
      { text: '취소', style: 'cancel' },
      {
        text: '내보내기',
        style: 'destructive',
        onPress: () =>
          kickMember(targetId, {
            onError: error =>
              Alert.alert('내보내지 못했어요', getMemberErrorMessage(error)),
          }),
      },
    ]);
  }

  /** 여행에서 나가기 전에 한 번 확인합니다. 방장에게는 나가기 버튼이 없습니다. */
  function handlePressLeave() {
    Alert.alert('여행 나가기', '이 여행에서 나갈까요? 다시 참여할 수 없어요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '나가기',
        style: 'destructive',
        onPress: () =>
          leaveTrip(undefined, {
            // 이 여행 화면은 더 볼 수 없으므로 내 여행 목록이 있는 홈으로 돌아갑니다.
            onSuccess: () => router.dismissTo('/'),
            onError: error =>
              Alert.alert('나가지 못했어요', getMemberErrorMessage(error)),
          }),
      },
    ]);
  }

  /** 방장이 여행을 삭제하기 전에 한 번 확인합니다. */
  function handlePressDelete() {
    Alert.alert(
      '여행 삭제',
      '이 여행을 삭제할까요? 모든 멤버의 코스·지출·채팅 기록이 함께 지워지고 되돌릴 수 없어요.',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: () =>
            deleteTrip(undefined, {
              onSuccess: () => {
                router.dismissTo('/');
                Alert.alert('여행을 삭제했어요');
              },
              onError: error =>
                Alert.alert('삭제하지 못했어요', getDeleteErrorMessage(error)),
            }),
        },
      ],
    );
  }

  return (
    <FadeInView isAnimated={wasLoading} style={styles.screen}>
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
                <AppText style={[styles.label, styles.memberName]}>
                  {member.nickname}
                  {member.member_id === memberId ? ' (나)' : ''}
                </AppText>
                {/* 방장은 다른 구성원을 내보낼 수 있습니다. 방장 자신에게는 버튼이 없습니다. */}
                {isHost && member.member_id !== memberId ? (
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel={`${member.nickname} 내보내기`}
                    disabled={isKicking}
                    onPress={() =>
                      handlePressKick(member.member_id, member.nickname)
                    }
                    feedback="fade"
                    style={[styles.kick, isKicking && styles.pressed]}
                  >
                    <UserMinus size={16} color={Colors.danger} />
                    <AppText style={styles.kickLabel}>내보내기</AppText>
                  </PressableScale>
                ) : null}
              </View>
            ))}
          </View>
          {/* 여행 이름은 방장만 고칠 수 있습니다. */}
          {isHost ? (
            <PressableScale
              accessibilityRole="button"
              onPress={() => setIsRenaming(true)}
              feedback="fade"
              style={styles.edit}
            >
              <View style={styles.inviteIcon}>
                <Pencil size={16} color={Colors.main} />
              </View>
              <AppText style={styles.label}>여행 이름 수정</AppText>
            </PressableScale>
          ) : null}
          {/* 초대 코드는 방장에게만 내려오므로 방장만 초대할 수 있습니다. */}
          {inviteCode ? (
            <PressableScale
              accessibilityRole="button"
              onPress={() => setIsInviting(true)}
              feedback="fade"
              style={styles.invite}
            >
              <View style={styles.inviteIcon}>
                <Plus size={16} color={Colors.main} />
              </View>
              <AppText style={styles.label}>초대하기</AppText>
            </PressableScale>
          ) : null}
        </TripSummaryCard>

        <View style={styles.menus}>
          {MENUS.map(({ label, Icon, pathname }) => (
            <View key={label} style={styles.menu}>
              <Link href={{ pathname, params: { tripId } }} asChild>
                <PressableScale accessibilityRole="link" style={styles.tile}>
                  <Icon size={20} color={Colors.text} />
                  <AppText style={styles.label}>{label}</AppText>
                </PressableScale>
              </Link>
            </View>
          ))}
        </View>

        {/* 방장은 나갈 수 없는 대신 여행을 삭제합니다. */}
        {isHost ? (
          <Button
            title={isDeleting ? '삭제하는 중…' : '여행 삭제'}
            variant="outline"
            disabled={isDeleting}
            onPress={handlePressDelete}
          />
        ) : (
          <Button
            title={isLeaving ? '나가는 중…' : '여행 나가기'}
            variant="outline"
            disabled={isLeaving}
            onPress={handlePressLeave}
          />
        )}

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
    </FadeInView>
  );
}

/** 나가기·내보내기 실패 안내. 서버 코드로 나눕니다. */
function getMemberErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === ErrorCode.HOST_CANNOT_LEAVE) {
      return '방장은 여행에서 나갈 수 없어요.';
    }
    if (error.code === ErrorCode.GUEST_CANNOT_KICK) {
      return '방장만 멤버를 내보낼 수 있어요.';
    }
    if (error.code === ErrorCode.TRIP_MEMBER_NOT_FOUND) {
      return '이미 여행에 없는 멤버예요.';
    }
    return error.message;
  }
  return '잠시 후 다시 시도해 주세요.';
}

/** 여행 삭제 실패 안내. 서버 코드로 나눕니다. */
function getDeleteErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === ErrorCode.FORBIDDEN) {
      return '방장만 여행을 삭제할 수 있어요.';
    }
    return error.message;
  }
  return '잠시 후 다시 시도해 주세요.';
}

const styles = StyleSheet.create({
  loadingSummary: { height: 260, borderRadius: Radius.lg },
  loadingMembers: { height: 120 },
  loadingMenu: { height: 60, borderRadius: Radius.sm },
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
  // 이름이 남는 칸을 차지해 내보내기 버튼이 오른쪽 끝에 붙습니다.
  memberName: { flex: 1 },
  kick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  kickLabel: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.danger,
  },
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
