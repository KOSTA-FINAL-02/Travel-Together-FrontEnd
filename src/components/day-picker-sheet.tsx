import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FormSheet } from '@/components/form-sheet';
import { OptionChip } from '@/components/option-chip';
import { Spacing } from '@/constants/theme';

type DayPickerSheetProps = {
  placeName: string;
  days: number[];
  /**
   * 이 장소가 이미 담긴 일차. 칩에 "담김"을 붙여 보여 줍니다(고를 수는 있음).
   * 넘기지 않으면 아무 표시도 하지 않습니다.
   */
  addedDays?: number[];
  /**
   * 꽉 차서 더 담을 수 없는 일차. 칩에 "가득"을 붙이고 고를 수 없게 합니다.
   * 넘기지 않으면 모든 일차를 고를 수 있습니다.
   */
  fullDays?: number[];
  onSubmit: (day: number) => void;
  onClose: () => void;
};

/** 일차를 모른 채 '일정 추가'를 눌렀을 때 담을 일차를 고르는 하단 창 */
export function DayPickerSheet({
  placeName,
  days,
  addedDays = [],
  fullDays = [],
  onSubmit,
  onClose,
}: DayPickerSheetProps) {
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  return (
    <FormSheet
      title={placeName}
      subtitle="담을 일차를 선택해주세요"
      submitTitle="담기"
      // 고른 일차가 창을 연 사이 꽉 찼으면 담지 않습니다.
      canSubmit={selectedDay !== null && !fullDays.includes(selectedDay)}
      onSubmit={() => {
        if (selectedDay !== null && !fullDays.includes(selectedDay)) {
          onSubmit(selectedDay);
        }
      }}
      onClose={onClose}
    >
      <View style={styles.chips}>
        {days.map(day => (
          <OptionChip
            key={day}
            label={getDayLabel(day, addedDays, fullDays)}
            isSelected={selectedDay === day}
            isDisabled={fullDays.includes(day)}
            onPress={() => setSelectedDay(day)}
          />
        ))}
      </View>
    </FormSheet>
  );
}

/** 칩 글자: 꽉 찬 일차는 "가득", 이 장소가 담긴 일차는 "담김" */
function getDayLabel(day: number, addedDays: number[], fullDays: number[]) {
  if (fullDays.includes(day)) return `${day}일차 · 가득`;
  if (addedDays.includes(day)) return `${day}일차 · 담김`;
  return `${day}일차`;
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
});
