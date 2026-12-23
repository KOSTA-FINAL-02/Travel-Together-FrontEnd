import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { DateCandidateSheet } from '@/components/trip/date-candidate-sheet';
import {
  type DateCandidate,
  formatDateRange,
  getDateCandidates,
  getTodayKey,
} from '@/components/trip/trip-date-candidates';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { useUpdateTrip } from '@/hooks/use-trip';
import type {
  GetAvailableDatesResponse,
  TripMemberSummary,
} from '@/types/trip';

type DateCandidateSectionProps = {
  tripId: string;
  duration: number;
  /** 여행의 현재 구성원. 후보는 이 사람들이 모두 골랐을 때만 나옵니다. */
  tripMembers: TripMemberSummary[];
  availableDates: GetAvailableDatesResponse;
  /** 이미 정한 여행 날짜. 정하지 않았으면 null */
  confirmedStart: string | null;
  confirmedEnd: string | null;
  /** 구성원 날짜나 여행 정보를 다시 받지 못해 옛 값일 수 있으면 true. 이때는 여행 날짜를 정하지 않습니다. */
  isOutdated: boolean;
};

/**
 * 방장에게 정해진 여행 날짜를 보여 주고, 날짜를 정하는 하단 창을 여는 카드.
 * 구성원이 모두 날짜를 골라야 창에 후보가 나옵니다.
 */
export function DateCandidateSection({
  tripId,
  duration,
  tripMembers,
  availableDates,
  confirmedStart,
  confirmedEnd,
  isOutdated,
}: DateCandidateSectionProps) {
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  // 창을 닫아도 저장 중 상태와 실패 안내가 남도록 창이 아니라 여기에 둡니다.
  const { mutate, isPending, variables, error, reset } = useUpdateTrip(tripId);
  const { pendingNicknames, candidates } = getDateCandidates(
    tripMembers,
    availableDates,
    duration,
    getTodayKey(),
  );
  const hasConfirmedDate = confirmedStart !== null && confirmedEnd !== null;

  function handleOpen() {
    // 지난번 실패 안내는 새로 열 때 지웁니다.
    if (!isPending) reset();
    setIsSheetOpen(true);
  }

  function handleSubmit(candidate: DateCandidate) {
    // 옛 값으로 계산한 후보는 그사이 다른 구성원이 뺀 날짜일 수 있습니다. 서버는 확정할 때 다시 확인하지 않습니다.
    if (isPending || isOutdated) return;
    mutate(candidate, { onSuccess: () => setIsSheetOpen(false) });
  }

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <View style={styles.texts}>
          <AppText accessibilityRole="header" style={styles.label}>
            여행 날짜
          </AppText>
          <AppText style={styles.value}>
            {hasConfirmedDate
              ? formatDateRange(confirmedStart, confirmedEnd)
              : '아직 정하지 않았어요'}
          </AppText>
        </View>
        <Button
          title={
            isPending ? '정하는 중...' : hasConfirmedDate ? '바꾸기' : '정하기'
          }
          accessibilityLabel={
            hasConfirmedDate ? '여행 날짜 바꾸기' : '여행 날짜 정하기'
          }
          variant="secondary"
          size="sm"
          onPress={handleOpen}
        />
      </View>
      {error && !isSheetOpen ? (
        <AppText accessibilityRole="alert" style={styles.error}>
          {error.message}
        </AppText>
      ) : null}
      {isSheetOpen ? (
        <DateCandidateSheet
          pendingNicknames={pendingNicknames}
          candidates={candidates}
          duration={duration}
          confirmedStart={confirmedStart}
          submittingStart={isPending ? (variables.start_date ?? null) : null}
          isOutdated={isOutdated}
          isPending={isPending}
          errorMessage={error?.message ?? null}
          onSubmit={handleSubmit}
          onClose={() => setIsSheetOpen(false)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    backgroundColor: Colors.surface,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  texts: { flex: 1, gap: Spacing.xs },
  label: { fontSize: FontSize.sm, color: Colors.textSecondary },
  value: { fontSize: FontSize.title, fontWeight: '700', color: Colors.text },
  error: { fontSize: FontSize.body, color: Colors.errorText },
});
