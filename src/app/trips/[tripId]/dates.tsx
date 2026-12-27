import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { LoadingScreen } from '@/components/loading-screen';
import { Skeleton } from '@/components/skeleton';
import {
  AvailabilityCalendar,
  type Availability,
} from '@/components/trip/availability-calendar';
import { getMemberColors } from '@/components/trip/member-colors';
import { MemberDateStatus } from '@/components/trip/member-date-status';
import { TextLink } from '@/components/trip/text-link';
import { getTodayKey } from '@/components/trip/trip-date-candidates';
import { TripDatePicker } from '@/components/trip/trip-date-picker';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import {
  isTripAccessRefused,
  isTripNotFound,
  useAvailableDates,
  useClearTripCache,
  useRefreshTripOnFocus,
  useTrip,
  useUpdateAvailableDates,
} from '@/hooks/use-trip';
import { useAuthStore } from '@/stores/auth-store';
import type { GetAvailableDatesResponse } from '@/types/trip';

/** 날짜별로 갈 수 있는 구성원 수를 세어 전원·일부 가능 여부를 구합니다. */
function getAvailability(
  members: GetAvailableDatesResponse,
  memberId: number | null,
  myDates: string[],
) {
  const counts = new Map<string, number>();
  const count = (date: string) => counts.set(date, (counts.get(date) ?? 0) + 1);

  // 내 날짜는 서버에 저장된 값이 아니라 지금 고른 값을 씁니다.
  members.forEach(member => {
    if (member.member_id !== memberId) member.dates.forEach(count);
  });
  myDates.forEach(count);

  const availability: Record<string, Availability> = {};
  counts.forEach((total, date) => {
    availability[date] = total === members.length ? 'ALL' : 'PARTIAL';
  });
  return availability;
}

export default function DatesScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const memberId = useAuthStore(state => state.memberId);
  const {
    data,
    isPending,
    error,
    refetch,
    isRefetching,
    dataUpdatedAt,
    errorUpdatedAt,
  } = useAvailableDates(tripId);
  const update = useUpdateAvailableDates(tripId);
  // 여행 정보는 방장인지·일수·구성원을 알려 줍니다. 가능한 날짜와 따로 받으므로 실패도 따로 다룹니다.
  const {
    data: trip,
    isPending: isTripPending,
    isError: hasTripError,
    error: tripError,
    refetch: refetchTrip,
    isRefetching: isRefetchingTrip,
    dataUpdatedAt: tripDataUpdatedAt,
    errorUpdatedAt: tripErrorUpdatedAt,
  } = useTrip(tripId);
  // 들어올 때마다 여행 정보와 구성원들의 가능한 날짜를 다시 받습니다(다른 구성원이 방금 골랐을 수 있음).
  useRefreshTripOnFocus(tripId);
  const clearTripCache = useClearTripCache(tripId);
  // 아직 고르지 않았으면 서버에 저장된 내 날짜를 보여줍니다.
  const [editedDates, setEditedDates] = useState<string[] | null>(null);
  // 방장이 여행 날짜를 정하다가 '내 날짜 수정'을 눌렀는지
  const [isEditingMine, setIsEditingMine] = useState(false);
  // 내 날짜를 저장했는지. 이동은 저장한 순간의 값이 아니라 역할을 확인한 뒤 정합니다(아래 effect).
  const [hasSaved, setHasSaved] = useState(false);
  // 방장이 여행 날짜를 정했는지. 정하면 돌아갑니다(아래 effect).
  const [hasConfirmed, setHasConfirmed] = useState(false);
  // 내 역할. 여행 정보를 받기 전에는 모름(null)이고, 모르는 동안은 구성원으로 처리하지 않습니다.
  const myRole =
    trip?.trip_members.find(member => member.member_id === memberId)?.role ??
    null;

  // 저장 뒤 구성원으로 확인되면 돌아갑니다(구성원은 여행 날짜를 정하지 않음).
  // 방장이거나 아직 모르면 화면에 남고, 방장은 여행 날짜까지 정하면 돌아갑니다. 저장 중에 여행 정보가 도착해도 그때 맞게 정해집니다.
  // 이 화면이 보일 때만 돌아갑니다. useFocusEffect 는 보이는 동안 의존값이 바뀌면 다시 실행되고,
  // 다른 화면에 가려진 동안에는 실행되지 않다가 다시 보일 때 실행됩니다. 그래서 위에 올라온 화면을 닫지 않습니다.
  useFocusEffect(
    useCallback(() => {
      if (hasConfirmed || (hasSaved && myRole === 'GUEST')) router.back();
    }, [hasConfirmed, hasSaved, myRole]),
  );

  if (isPending) {
    return (
      <LoadingScreen>
        <Skeleton style={styles.loadingTitle} />
        <Skeleton style={styles.loadingCalendar} />
        <Skeleton style={styles.loadingMembers} />
      </LoadingScreen>
    );
  }

  // 이 여행을 더 볼 수 없다는 응답(나갔거나 강퇴됨 40300, 삭제됨 40403)은 다시 받아도 같습니다.
  // 받아 둔 날짜가 있어도 보여 주지 않습니다. 아래 "최신이 아닐 수 있음" 안내로 넘기지 않습니다.
  // (강퇴는 웹소켓 알림으로도 오지만, 그때 연결이 끊겨 있었으면 이 응답으로만 알 수 있습니다)
  // 삭제된 여행이면 여행 정보 조회는 40403 이지만, 가능한 날짜 조회는 구성원을 찾지 못해 40300 으로 옵니다.
  // 그래서 둘 중 하나라도 40403 이면 삭제로 안내합니다.
  const queryErrors = [error, tripError];
  if (queryErrors.some(isTripAccessRefused)) {
    return (
      <View style={styles.center}>
        <AppText style={styles.guide}>
          {queryErrors.some(isTripNotFound)
            ? '삭제된 여행이에요.'
            : '여행에서 나갔거나 내보내졌어요.'}
        </AppText>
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

  // 받아 둔 날짜가 없을 때만 전체를 오류 화면으로 바꿉니다.
  // 받아 둔 날짜가 있는데 다시 받기만 실패했으면 화면(저장 안내·달력)은 두고 아래에 안내합니다.
  if (data === undefined) {
    return (
      <View style={styles.center}>
        <AppText style={styles.guide}>
          {error?.message ?? '가능한 날짜를 불러오지 못했어요.'}
        </AppText>
        <Button
          title="다시 불러오기"
          variant="secondary"
          onPress={() => void refetch()}
        />
      </View>
    );
  }

  const savedDates =
    data.find(member => member.member_id === memberId)?.dates ?? [];
  const selectedDates = editedDates ?? savedDates;
  const availability = getAvailability(data, memberId, selectedDates);
  // 달력의 내 점도 저장된 값이 아니라 지금 고른 값으로 찍습니다.
  const memberDates = data.map(member =>
    member.member_id === memberId
      ? { ...member, dates: selectedDates }
      : member,
  );
  const members = trip?.trip_members ?? data;
  const memberColors = getMemberColors(
    [...members, ...data].map(member => member.member_id),
  );
  // 달력을 처음 열 달. 저장한 내 날짜가 없으면 다른 구성원이 고른 첫 날의 달로 엽니다.
  const todayKey = getTodayKey();
  const initialDate =
    savedDates.find(date => date >= todayKey) ??
    data
      .flatMap(member => member.dates)
      .filter(date => date >= todayKey)
      .sort()[0];

  // 받아 둔 값은 있는데, 마지막으로 서버에서 받은 뒤에 다시 받기가 실패한 상태(네트워크·서버 오류).
  // 조회 상태(isError) 대신 "받은 시각 < 마지막 실패 시각"으로 봅니다. 내 날짜 저장은 캐시를 직접 바꿔 isError 를 지우지만
  // 받은 시각은 그대로 두므로(useUpdateAvailableDates), 이 상태는 서버에서 새로 받는 데 성공해야만 풀립니다.
  // 이때는 달력과 저장 안내는 두고 위에 안내하되, 옛 값을 바탕으로 한 쓰기는 막습니다.
  // - 내 날짜 저장: 다른 기기에서 바꾼 내 날짜를 옛 배열로 덮어쓸 수 있습니다(서버가 통째로 바꿈). 고른 날짜는 남아 다시 불러온 뒤 저장할 수 있습니다.
  // - 여행 날짜 확정: 후보가 그사이 다른 구성원이 뺀 날짜일 수 있습니다(서버는 확정할 때 다시 확인하지 않음).
  // (여행 정보가 아예 없을 때의 실패는 아래 여행 정보 영역이 따로 안내합니다)
  const hasDatesRefetchFailed = errorUpdatedAt > dataUpdatedAt;
  const isOutdated =
    hasDatesRefetchFailed ||
    (tripErrorUpdatedAt > tripDataUpdatedAt && trip !== undefined);
  const isRefetchingAny = isRefetching || isRefetchingTrip;
  const handleRefetch = () => {
    void refetch();
    void refetchTrip();
  };

  const handleToggle = (date: string) => {
    setHasSaved(false);
    setEditedDates(
      selectedDates.includes(date)
        ? selectedDates.filter(item => item !== date)
        : [...selectedDates, date],
    );
  };

  // 방장은 내 날짜를 저장하고 나면 같은 자리의 달력에서 여행 날짜를 정합니다.
  // 내 날짜를 고르는 중(editedDates)이면 여행 정보가 늦게 와도 달력을 바꾸지 않습니다.
  const isPickingTripDate =
    myRole === 'HOST' &&
    !isEditingMine &&
    editedDates === null &&
    (savedDates.length > 0 || trip?.start_date != null);

  const handleSubmit = () => {
    if (update.isPending || hasDatesRefetchFailed) return;
    update.mutate(
      { dates: [...selectedDates].sort() },
      {
        // 이 콜백은 useUpdateAvailableDates 의 내 항목 반영과 다시 받기가 끝난 뒤에 불립니다.
        // 그래서 고른 값을 지워도 화면은 다시 받은 값(실패했으면 반영해 둔 내 날짜)을 보여 줍니다.
        // 방장은 화면에 남아 방금 저장한 날짜가 반영된 후보로 바로 여행 날짜를 정하고, 구성원은 위 effect 가 돌려보냅니다.
        onSuccess: () => {
          setEditedDates(null);
          setIsEditingMine(false);
          setHasSaved(true);
        },
      },
    );
  };

  // 저장한 날짜가 있으면 모두 지우는 것도 저장할 수 있습니다. 가능한 날짜가 옛 값일 수 있으면 저장하지 않습니다(위 설명).
  const canSubmit =
    !update.isPending &&
    !hasDatesRefetchFailed &&
    (selectedDates.length > 0 || savedDates.length > 0);

  const outdatedNotice = isOutdated ? (
    <View style={styles.refetchError}>
      <AppText accessibilityRole="alert" style={styles.refetchErrorText}>
        최신 정보를 불러오지 못했어요. 지금 보이는 날짜와 멤버가 최신이 아닐 수
        있어요.
      </AppText>
      <Button
        title={isRefetchingAny ? '다시 불러오는 중…' : '다시 불러오기'}
        variant="secondary"
        disabled={isRefetchingAny}
        onPress={handleRefetch}
      />
    </View>
  ) : null;

  if (isPickingTripDate && trip !== undefined) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <TripDatePicker
          tripId={tripId}
          duration={trip.duration}
          tripMembers={trip.trip_members}
          availableDates={data}
          availability={availability}
          memberColors={memberColors}
          confirmedStart={trip.start_date}
          isOutdated={isOutdated}
          notice={outdatedNotice}
          onEditMine={() => {
            setHasSaved(false);
            setIsEditingMine(true);
          }}
          onConfirmed={() => setHasConfirmed(true)}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heading}>
          <AppText accessibilityRole="header" style={styles.title}>
            언제 갈 수 있나요?
          </AppText>
          <AppText style={styles.guide}>
            갈 수 있는 날을 모두 눌러 주세요.
          </AppText>
        </View>
        {outdatedNotice}
        <AvailabilityCalendar
          selectedDates={selectedDates}
          availability={availability}
          memberDates={memberDates}
          memberColors={memberColors}
          initialDate={initialDate}
          onPressDate={handleToggle}
          isDisabled={update.isPending}
        />
        <MemberDateStatus
          members={members}
          availableDates={data}
          memberColors={memberColors}
        />
        {/* 여행 정보를 받는 동안·실패했을 때도 달력과 고른 날짜는 그대로 두고 이 영역만 안내합니다. */}
        {isTripPending ? (
          <ActivityIndicator color={Colors.textSecondary} />
        ) : hasTripError && trip === undefined ? (
          <View style={styles.tripError}>
            <AppText accessibilityRole="alert" style={styles.tripErrorText}>
              여행 정보를 불러오지 못했어요. {tripError.message}
            </AppText>
            <Button
              title={isRefetchingTrip ? '다시 불러오는 중…' : '다시 시도'}
              variant="secondary"
              disabled={isRefetchingTrip}
              onPress={() => void refetchTrip()}
            />
          </View>
        ) : null}
      </ScrollView>

      {hasSaved && myRole !== 'GUEST' ? (
        <AppText accessibilityRole="alert" style={styles.notice}>
          내 날짜를 저장했어요.
        </AppText>
      ) : null}
      {hasDatesRefetchFailed ? (
        <AppText style={styles.notice}>
          최신 날짜를 다시 불러온 뒤에 저장할 수 있어요.
        </AppText>
      ) : null}
      {update.error ? (
        <AppText accessibilityRole="alert" style={styles.error}>
          {update.error.message}
        </AppText>
      ) : null}
      <View style={styles.actions}>
        <Button
          title={
            update.isPending
              ? '저장하는 중…'
              : selectedDates.length > 0
                ? `${selectedDates.length}일 저장`
                : '저장'
          }
          disabled={!canSubmit}
          onPress={handleSubmit}
        />
        {isEditingMine ? (
          <TextLink
            title="수정 취소"
            disabled={update.isPending}
            onPress={() => {
              update.reset();
              setEditedDates(null);
              setIsEditingMine(false);
            }}
          />
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  center: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.md,
    gap: Spacing.sm,
    backgroundColor: Colors.background,
  },
  loadingTitle: { width: '60%', height: FontSize.xl },
  loadingCalendar: { height: 360 },
  loadingMembers: { height: 120 },
  content: { padding: Spacing.md, gap: Spacing.md },
  heading: { gap: Spacing.xs },
  title: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.text },
  guide: { fontSize: FontSize.body, color: Colors.textSecondary },
  error: {
    paddingHorizontal: Spacing.md,
    fontSize: FontSize.body,
    color: Colors.errorText,
  },
  notice: {
    paddingHorizontal: Spacing.md,
    fontSize: FontSize.body,
    color: Colors.textSecondary,
  },
  actions: { padding: Spacing.md, gap: Spacing.xs },
  tripError: { gap: Spacing.sm },
  refetchError: { gap: Spacing.sm },
  refetchErrorText: { fontSize: FontSize.body, color: Colors.errorText },
  tripErrorText: { fontSize: FontSize.body, color: Colors.errorText },
});
