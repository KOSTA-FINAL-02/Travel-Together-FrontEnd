import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FormSheet } from '@/components/form-sheet';
import { OptionChip } from '@/components/option-chip';
import { Spacing } from '@/constants/theme';

type DayPickerSheetProps = {
  placeName: string;
  days: number[];
  onSubmit: (day: number) => void;
  onClose: () => void;
};

/** 일차를 모른 채 '일정 추가'를 눌렀을 때 담을 일차를 고르는 하단 창 */
export function DayPickerSheet({
  placeName,
  days,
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
            label={`${day}일차`}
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
