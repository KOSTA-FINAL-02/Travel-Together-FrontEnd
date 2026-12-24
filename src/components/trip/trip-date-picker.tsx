import { type ReactNode, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { MemberDateStatus } from '@/components/trip/member-date-status';
import { TextLink } from '@/components/trip/text-link';
import {
  type Availability,
  AvailabilityCalendar,
} from '@/components/trip/availability-calendar';
import {
  formatDateRange,
  getDateCandidates,
  getEndDate,
  getTodayKey,
  getUnavailableNicknames,
} from '@/components/trip/trip-date-candidates';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { useTodayKey } from '@/hooks/use-today-key';
import { useUpdateTrip } from '@/hooks/use-trip';
import type {
  GetAvailableDatesResponse,
  TripMemberSummary,
} from '@/types/trip';

type TripDatePickerProps = {
  tripId: string;
  duration: number;
  /** 여행의 현재 구성원. 추천은 이 중 날짜를 고른 사람들로 계산합니다. */
  tripMembers: TripMemberSummary[];
  availableDates: GetAvailableDatesResponse;
  /** 달력에 칠할 구성원들의 가능 여부. 날짜(YYYY-MM-DD)별 */
  availability: Record<string, Availability>;
  /** 구성원별 점 색 */
  memberColors: Record<number, string>;
  /** 이미 정한 여행의 출발일. 정하지 않았으면 null */
  confirmedStart: string | null;
  /** 구성원 날짜나 여행 정보를 다시 받지 못해 옛 값일 수 있으면 true. 이때는 여행 날짜를 정하지 않습니다. */
  isOutdated: boolean;
  /** 달력 위에 보여 줄 안내 */
  notice: ReactNode;
  onEditMine: () => void;
  /** 여행 날짜를 저장한 뒤 */
  onConfirmed: () => void;
};

/**
 * 방장이 달력에서 출발일을 눌러 여행 날짜를 정하는 화면.
 * 처음에는 정한 날짜를, 없으면 날짜를 고른 사람이 모두 갈 수 있는 가장 빠른 구간을 추천으로 잡아 둡니다.
 * 못 가는 구성원이 있는 날도 안내만 하고 정할 수 있습니다.
 */
export function TripDatePicker({
  tripId,
  duration,
  tripMembers,
  availableDates,
  availability,
  memberColors,
  confirmedStart,
  isOutdated,
  notice,
  onEditMine,
  onConfirmed,
}: TripDatePickerProps) {
  const { mutate, isPending, error, reset } = useUpdateTrip(tripId);
  const todayKey = useTodayKey();
  // 방장이 직접 누르거나 정하기를 누른 출발일. 누르기 전에는 아래에서 정한 날짜나 추천을 씁니다.
  const [pickedStart, setPickedStart] = useState<string | null>(null);

  const { pendingNicknames, candidates } = getDateCandidates(
    tripMembers,
    availableDates,
    duration,
    todayKey,
  );
  const hasPending = pendingNicknames.length > 0;
  const start =
    pickedStart ?? confirmedStart ?? candidates[0]?.start_date ?? null;
  const end = start === null ? null : getEndDate(start, duration);
  const isConfirmed = start !== null && start === confirmedStart;
  // 고른 뒤 자정이 지나 지난 날짜가 됐으면, 다른 날짜로 바꾸지 않고 다시 고르게 합니다.
  const isPast = start !== null && !isConfirmed && start < todayKey;
  const unavailableNicknames =
    start === null
      ? []
      : getUnavailableNicknames(tripMembers, availableDates, start, duration);

  // 잡아 둘 구간이 없을 때, 누군가 갈 수 있는 첫 날의 달로 엽니다.
  const firstAvailableDate = Object.keys(availability)
    .filter(date => date >= todayKey)
    .sort()[0];

  // 정한 날짜 그대로면 보내지 않습니다. 다른 기기에서 바꾼 날짜를 고르지도 않은 옛 날짜로 되돌리지 않게 합니다.
  const canSubmit =
    start !== null && !isConfirmed && !isPast && !isPending && !isOutdated;

  function getStatusText() {
    if (start === null || end === null) {
      return hasPending
        ? `아직 모두 겹치는 ${duration}일이 없어요`
        : `모두가 갈 수 있는 ${duration}일이 없어요`;
    }
    const range = formatDateRange(start, end);
    if (isPast) return `${range} · 지난 날짜예요. 다시 골라 주세요`;
    if (unavailableNicknames.length > 0) {
      return `${range} · ${unavailableNicknames.join(', ')}님은 못 가는 날이 있어요`;
    }
    // 고르지 않은 사람은 갈 수 있는지 모르므로 모두 갈 수 있다고 하지 않습니다.
    return hasPending
      ? `${range} · 아직 ${pendingNicknames.length}명이 안 골랐어요`
      : `${range} · 모두 갈 수 있어요`;
  }

  function handlePressDate(date: string) {
    reset();
    setPickedStart(date);
  }

  function handleSubmit() {
    // 서버는 지난 날짜도 저장합니다. 화면이 자정을 넘긴 순간 누를 수 있어 보내기 직전에 다시 확인합니다.
    if (!canSubmit || start < getTodayKey()) return;
    // 추천은 다시 받으면 바뀔 수 있습니다. 실패한 뒤 다시 눌러도 같은 날짜를 보내도록 고른 날짜로 고정합니다.
    setPickedStart(start);
    mutate(
      { start_date: start, end_date: getEndDate(start, duration) },
      { onSuccess: onConfirmed },
    );
  }

  return (
    <>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heading}>
          <AppText accessibilityRole="header" style={styles.title}>
            {isConfirmed
              ? '여행 날짜를 정했어요'
              : start === null
                ? '언제 떠날까요?'
                : '이 날은 어때요?'}
          </AppText>
          <AppText style={styles.guide}>
            {start === null
              ? `출발일을 누르면 ${duration}일이 선택돼요.`
              : '다른 출발일을 눌러 바꿀 수 있어요.'}
          </AppText>
        </View>
        {notice}
        <AvailabilityCalendar
          availability={availability}
          memberDates={availableDates}
          memberColors={memberColors}
          range={start === null || end === null ? null : { start, end }}
          initialDate={firstAvailableDate}
          onPressDate={handlePressDate}
          isDisabled={isPending}
        />
        <MemberDateStatus
          members={tripMembers}
          availableDates={availableDates}
          memberColors={memberColors}
        />
      </ScrollView>

      <View style={styles.actions}>
        <AppText
          style={
            isPast || unavailableNicknames.length > 0
              ? styles.warning
              : styles.status
          }
        >
          {getStatusText()}
        </AppText>
        {error !== null ? (
          <AppText accessibilityRole="alert" style={styles.error}>
            {error.message}
          </AppText>
        ) : null}
        <Button
          title={
            isPending
              ? '정하는 중...'
              : start === null
                ? '출발일을 눌러 주세요'
                : '이 날짜로 정하기'
          }
          disabled={!canSubmit}
          onPress={handleSubmit}
        />
        <TextLink
          title="내 날짜 수정"
          disabled={isPending}
          onPress={onEditMine}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, gap: Spacing.md },
  heading: { gap: Spacing.xs },
  title: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.text },
  guide: { fontSize: FontSize.body, color: Colors.textSecondary },
  actions: { padding: Spacing.md, gap: Spacing.sm },
  status: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  warning: {
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    backgroundColor: Colors.suggestion,
    fontSize: FontSize.body,
    color: Colors.navy,
    textAlign: 'center',
  },
  error: { fontSize: FontSize.body, color: Colors.errorText },
});
