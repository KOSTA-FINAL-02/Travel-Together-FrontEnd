import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import {
  AvailabilityCalendar,
  type Availability,
} from '@/components/trip/availability-calendar';
import { DateCandidateSection } from '@/components/trip/date-candidate-section';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import {
  useAvailableDates,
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
  const { data, isPending, isError, error, refetch, isRefetching } =
    useAvailableDates(tripId);
  const update = useUpdateAvailableDates(tripId);
  // 여행 정보는 방장인지·일수·구성원을 알려 줍니다. 가능한 날짜와 따로 받으므로 실패도 따로 다룹니다.
  const {
    data: trip,
    isPending: isTripPending,
    isError: hasTripError,
    error: tripError,
    refetch: refetchTrip,
    isRefetching: isRefetchingTrip,
  } = useTrip(tripId);
  // 들어올 때마다 여행 정보와 구성원들의 가능한 날짜를 다시 받습니다(다른 구성원이 방금 골랐을 수 있음).
  useRefreshTripOnFocus(tripId);
  // 아직 고르지 않았으면 서버에 저장된 내 날짜를 보여줍니다.
  const [editedDates, setEditedDates] = useState<string[] | null>(null);
  // 내 날짜를 저장했는지. 이동은 저장한 순간의 값이 아니라 역할을 확인한 뒤 정합니다(아래 effect).
  const [hasSaved, setHasSaved] = useState(false);
  // 내 역할. 여행 정보를 받기 전에는 모름(null)이고, 모르는 동안은 구성원으로 처리하지 않습니다.
  const myRole =
    trip?.trip_members.find(member => member.member_id === memberId)?.role ??
    null;

  // 저장 뒤 구성원으로 확인되면 돌아갑니다(구성원은 여행 날짜를 정하지 않음).
  // 방장이거나 아직 모르면 화면에 남습니다. 저장 중에 여행 정보가 도착해도 그때 맞게 정해집니다.
  useEffect(() => {
    if (hasSaved && myRole === 'GUEST') router.back();
  }, [hasSaved, myRole]);

  if (isPending) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.textSecondary} />
      </View>
    );
  }

  // 받아 둔 날짜가 없을 때만 전체를 오류 화면으로 바꿉니다.
  // 받아 둔 날짜가 있는데 다시 받기만 실패했으면 화면(저장 안내·날짜 정하기)은 두고 아래에 안내합니다.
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

  const handleToggle = (date: string) => {
    setHasSaved(false);
    setEditedDates(
      selectedDates.includes(date)
        ? selectedDates.filter(item => item !== date)
        : [...selectedDates, date],
    );
  };

  // 방장만 여행 날짜를 정합니다. 후보는 서버에 저장된 구성원 날짜로 계산합니다.
  const isHost = myRole === 'HOST';

  const handleSubmit = () => {
    if (update.isPending) return;
    update.mutate(
      { dates: [...selectedDates].sort() },
      {
        // 저장한 날짜는 캐시에 이미 들어가 있어(useUpdateAvailableDates) 고른 값을 지워도 화면이 그대로입니다.
        // 방장은 화면에 남아 방금 저장한 날짜가 반영된 후보로 바로 여행 날짜를 정하고, 구성원은 위 effect 가 돌려보냅니다.
        onSuccess: () => {
          setEditedDates(null);
          setHasSaved(true);
        },
      },
    );
  };

  // 저장한 날짜가 있으면 모두 지우는 것도 저장할 수 있습니다.
  const canSubmit =
    !update.isPending && (selectedDates.length > 0 || savedDates.length > 0);

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <AppText style={styles.guide}>
          갈 수 있는 날을 모두 선택해 주세요.
        </AppText>
        {isError ? (
          <View style={styles.refetchError}>
            <AppText accessibilityRole="alert" style={styles.refetchErrorText}>
              최신 날짜를 불러오지 못했어요. 다른 구성원의 날짜가 최신이 아닐 수
              있어요.
            </AppText>
            <Button
              title={isRefetching ? '다시 불러오는 중...' : '다시 불러오기'}
              variant="secondary"
              disabled={isRefetching}
              onPress={() => void refetch()}
            />
          </View>
        ) : null}
        <AvailabilityCalendar
          selectedDates={selectedDates}
          availability={getAvailability(data, memberId, selectedDates)}
          onToggle={handleToggle}
          isDisabled={update.isPending}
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
              title={isRefetchingTrip ? '다시 불러오는 중...' : '다시 시도'}
              variant="secondary"
              disabled={isRefetchingTrip}
              onPress={() => void refetchTrip()}
            />
          </View>
        ) : isHost && trip !== undefined ? (
          <DateCandidateSection
            tripId={tripId}
            duration={trip.duration}
            tripMembers={trip.trip_members}
            availableDates={data}
            confirmedStart={trip.start_date}
          />
        ) : null}
      </ScrollView>

      {hasSaved && myRole !== 'GUEST' ? (
        <AppText accessibilityRole="alert" style={styles.saved}>
          내 날짜를 저장했어요.
        </AppText>
      ) : null}
      {update.error ? (
        <AppText accessibilityRole="alert" style={styles.error}>
          {update.error.message}
        </AppText>
      ) : null}
      <View style={styles.actions}>
        <Button
          title={update.isPending ? '저장하는 중...' : '날짜 선택'}
          disabled={!canSubmit}
          onPress={handleSubmit}
        />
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
  content: { padding: Spacing.md, gap: Spacing.md },
  guide: { fontSize: FontSize.body, color: Colors.textSecondary },
  error: {
    paddingHorizontal: Spacing.md,
    fontSize: FontSize.body,
    color: Colors.errorText,
  },
  saved: {
    paddingHorizontal: Spacing.md,
    fontSize: FontSize.body,
    color: Colors.textSecondary,
  },
  actions: { padding: Spacing.md },
  tripError: { gap: Spacing.sm },
  refetchError: { gap: Spacing.sm },
  refetchErrorText: { fontSize: FontSize.body, color: Colors.errorText },
  tripErrorText: { fontSize: FontSize.body, color: Colors.errorText },
});
