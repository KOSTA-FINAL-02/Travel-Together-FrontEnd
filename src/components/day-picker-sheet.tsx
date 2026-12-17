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
  onSubmit: (day: number) => void;
  onClose: () => void;
};

/** 일차를 모른 채 '일정 추가'를 눌렀을 때 담을 일차를 고르는 하단 창 */
export function DayPickerSheet({
  placeName,
  days,
  addedDays = [],
  onSubmit,
  onClose,
}: DayPickerSheetProps) {
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  return (
    <FormSheet
      title={placeName}
      subtitle="담을 일차를 선택해주세요"
      submitTitle="담기"
      canSubmit={selectedDay !== null}
      onSubmit={() => {
        if (selectedDay !== null) onSubmit(selectedDay);
      }}
      onClose={onClose}
    >
      <View style={styles.chips}>
        {days.map(day => (
          <OptionChip
            key={day}
            label={addedDays.includes(day) ? `${day}일차 · 담김` : `${day}일차`}
            isSelected={selectedDay === day}
            onPress={() => setSelectedDay(day)}
          />
        ))}
      </View>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
});
