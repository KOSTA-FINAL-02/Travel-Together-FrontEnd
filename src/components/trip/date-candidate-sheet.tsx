import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { FormSheet } from '@/components/form-sheet';
import {
  type DateCandidate,
  type DateCandidates,
  formatDateRange,
} from '@/components/trip/trip-date-candidates';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type DateCandidateSheetProps = DateCandidates & {
  duration: number;
  /** 이미 정한 여행 날짜. 정하지 않았으면 null */
  confirmedStart: string | null;
  /** 저장 중에 창을 닫았다 다시 열었을 때, 저장 중인 구간의 시작일. 저장 중이 아니면 null */
  submittingStart: string | null;
  /** 구성원 날짜나 여행 정보가 옛 값일 수 있으면 true. 이때는 여행 날짜를 정하지 않습니다. */
  isOutdated: boolean;
  isPending: boolean;
  errorMessage: string | null;
  onSubmit: (candidate: DateCandidate) => void;
  onClose: () => void;
};

/** 방장이 모두가 갈 수 있는 구간 중 하나를 골라 여행 날짜로 정하는 하단 창 */
export function DateCandidateSheet({
  pendingNicknames,
  candidates,
  duration,
  confirmedStart,
  submittingStart,
  isOutdated,
  isPending,
  errorMessage,
  onSubmit,
  onClose,
}: DateCandidateSheetProps) {
  // 방장이 직접 고른 시작일. 저장 중에 다시 열었으면 그때 고른 값에서 이어 갑니다.
  // 확정일로 초기화하면 안 됩니다.
  // 창을 연 사이 다른 기기에서 확정일이 바뀌면, 고르지도 않은 옛 확정일을 보내 되돌리게 됩니다.
  const [pickedStart, setPickedStart] = useState(submittingStart);
  // 표시용. 아직 고르지 않았으면 지금의 확정일을 고른 것처럼 보여 줍니다.
  const highlightedStart = pickedStart ?? confirmedStart;
  // 창을 연 사이 후보에서 빠진 구간은 고른 것으로 보지 않습니다.
  const picked = candidates.find(item => item.start_date === pickedStart);
  const canSubmit =
    picked !== undefined &&
    picked.start_date !== confirmedStart &&
    !isPending &&
    !isOutdated;

  return (
    <FormSheet
      title="언제 갈까요?"
      submitTitle={isPending ? '정하는 중...' : '이 날로 정하기'}
      canSubmit={canSubmit}
      onSubmit={() => {
        if (canSubmit) onSubmit(picked);
      }}
      onClose={onClose}
    >
      <View style={styles.body}>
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
              모두가 갈 수 있는 {duration}일이에요.
            </AppText>
            {/* 후보가 많아도 아래 버튼이 밀려나지 않게 목록만 따로 스크롤합니다. */}
            <ScrollView
              nestedScrollEnabled
              style={styles.scroll}
              contentContainerStyle={styles.list}
            >
              {candidates.map(candidate => {
                const isHighlighted = candidate.start_date === highlightedStart;
                return (
                  <Pressable
                    key={candidate.start_date}
                    accessibilityRole="button"
                    accessibilityState={{
                      selected: isHighlighted,
                      disabled: isPending,
                    }}
                    disabled={isPending}
                    onPress={() => setPickedStart(candidate.start_date)}
                    style={[
                      styles.item,
                      isHighlighted && styles.itemHighlighted,
                    ]}
                  >
                    <AppText style={styles.itemLabel}>
                      {formatDateRange(
                        candidate.start_date,
                        candidate.end_date,
                      )}
                    </AppText>
                    {candidate.start_date === confirmedStart ? (
                      <AppText style={styles.confirmed}>정해진 날짜</AppText>
                    ) : null}
                    {isHighlighted ? (
                      <Check size={20} color={Colors.main} />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </>
        )}
        {isOutdated ? (
          <AppText style={styles.guide}>
            최신 정보를 다시 불러온 뒤에 정할 수 있어요.
          </AppText>
        ) : null}
        {errorMessage !== null ? (
          <AppText accessibilityRole="alert" style={styles.error}>
            {errorMessage}
          </AppText>
        ) : null}
      </View>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: Spacing.md },
  guide: { fontSize: FontSize.body, color: Colors.textSecondary },
  scroll: { maxHeight: 280 },
  list: { gap: Spacing.sm },
  item: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    backgroundColor: Colors.surface,
  },
  itemHighlighted: {
    borderColor: Colors.main,
    backgroundColor: Colors.lightBlue,
  },
  itemLabel: {
    flex: 1,
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text,
  },
  confirmed: { fontSize: FontSize.sm, color: Colors.brand },
  error: { fontSize: FontSize.body, color: Colors.errorText },
});
