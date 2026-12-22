import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import {
  type DateCandidate,
  formatDateLabel,
  getDateCandidates,
  getTodayKey,
} from '@/components/trip/trip-date-candidates';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { useUpdateTrip } from '@/hooks/use-trip';
import type {
  GetAvailableDatesResponse,
  TripMemberSummary,
} from '@/types/trip';

/** 한 번에 보여 주는 후보 수. 더 있으면 앞쪽(빠른 날)만 보여 줍니다. */
const MAX_VISIBLE_CANDIDATES = 8;

type DateCandidateSectionProps = {
  tripId: string;
  duration: number;
  /** 여행의 현재 구성원. 후보는 이 사람들이 모두 골랐을 때만 나옵니다. */
  tripMembers: TripMemberSummary[];
  availableDates: GetAvailableDatesResponse;
  /** 이미 정한 여행 날짜. 정하지 않았으면 null */
  confirmedStart: string | null;
  /** 구성원 날짜나 여행 정보를 다시 받지 못해 옛 값일 수 있으면 true. 이때는 여행 날짜를 정하지 않습니다. */
  isOutdated: boolean;
};

/**
 * 방장이 전원이 갈 수 있는 날 중에서 여행 날짜를 정하는 영역.
 * 구성원이 모두 날짜를 골라야 후보가 나옵니다.
 */
export function DateCandidateSection({
  tripId,
  duration,
  tripMembers,
  availableDates,
  confirmedStart,
  isOutdated,
}: DateCandidateSectionProps) {
  const { pendingNicknames, candidates } = getDateCandidates(
    tripMembers,
    availableDates,
    duration,
    getTodayKey(),
  );
  const [pickedStart, setPickedStart] = useState<string | null>(null);
  const { mutate, isPending, error } = useUpdateTrip(tripId);
  const visible = candidates.slice(0, MAX_VISIBLE_CANDIDATES);
  const picked = candidates.find(item => item.start_date === pickedStart);

  function handleConfirm(candidate: DateCandidate) {
    // 옛 값으로 계산한 후보는 그사이 다른 구성원이 뺀 날짜일 수 있습니다. 서버는 확정할 때 다시 확인하지 않습니다.
    if (isPending || isOutdated) return;
    mutate(candidate);
  }

  return (
    <View style={styles.container}>
      <AppText accessibilityRole="header" style={styles.title}>
        여행 날짜 정하기
      </AppText>
      {pendingNicknames.length > 0 ? (
        <AppText style={styles.guide}>
          아직 날짜를 고르지 않은 구성원이 있어요. (
          {pendingNicknames.join(', ')})
        </AppText>
      ) : candidates.length === 0 ? (
        <AppText style={styles.guide}>
          모두가 갈 수 있는 {duration}일 연속 날짜가 없어요. 구성원에게 날짜를
          다시 골라 달라고 해 보세요.
        </AppText>
      ) : (
        <>
          <AppText style={styles.guide}>
            모두가 갈 수 있는 {duration}일 구간이에요. 하나를 골라 정해 주세요.
          </AppText>
          <View style={styles.list}>
            {visible.map(candidate => {
              const isPicked = candidate.start_date === pickedStart;
              const isConfirmed = candidate.start_date === confirmedStart;
              return (
                <Pressable
                  key={candidate.start_date}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isPicked }}
                  disabled={isPending}
                  onPress={() => setPickedStart(candidate.start_date)}
                >
                  <View style={[styles.item, isPicked && styles.itemPicked]}>
                    <AppText style={styles.itemLabel}>
                      {formatDateLabel(candidate.start_date)}
                      {duration > 1
                        ? ` ~ ${formatDateLabel(candidate.end_date)}`
                        : ''}
                    </AppText>
                    {isConfirmed ? (
                      <AppText style={styles.confirmed}>정해진 날짜</AppText>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
          {candidates.length > visible.length ? (
            <AppText style={styles.more}>
              외 {candidates.length - visible.length}개 구간이 더 있어요.
            </AppText>
          ) : null}
          {error ? (
            <AppText accessibilityRole="alert" style={styles.error}>
              {error.message}
            </AppText>
          ) : null}
          {isOutdated ? (
            <AppText style={styles.guide}>
              최신 정보를 다시 불러온 뒤에 정할 수 있어요.
            </AppText>
          ) : null}
          <Button
            title={isPending ? '정하는 중...' : '이 날짜로 정하기'}
            disabled={
              picked === undefined ||
              isPending ||
              isOutdated ||
              picked.start_date === confirmedStart
            }
            onPress={() => picked && handleConfirm(picked)}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.sm },
  title: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
  guide: { fontSize: FontSize.body, color: Colors.textSecondary },
  list: { gap: Spacing.sm },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  itemPicked: { borderColor: Colors.main },
  itemLabel: { fontSize: FontSize.body, fontWeight: '600', color: Colors.text },
  confirmed: { fontSize: FontSize.sm, color: Colors.main },
  more: { fontSize: FontSize.sm, color: Colors.textSecondary },
  error: { fontSize: FontSize.body, color: Colors.errorText },
});
