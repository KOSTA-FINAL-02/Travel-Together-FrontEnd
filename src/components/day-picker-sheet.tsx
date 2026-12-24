import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';

import { FormSheet } from '@/components/form-sheet';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import type { Course } from '@/types/course';

/** 일차 카드의 크기. 코스 탭의 일차 칩과 같은 폭이고, 상태 줄만큼 높습니다. */
const CARD_WIDTH = 72;
const CARD_HEIGHT = 64;
/** 크기가 고정이라 글자가 카드 밖으로 넘치지 않게 확대 배율을 막습니다. */
const CARD_MAX_FONT_SCALE = 1.2;

type DayPickerSheetProps = {
  placeName: string;
  days: Pick<Course, 'day' | 'date'>[];
  /**
   * 이 장소가 이미 담긴 일차. 카드에 "담김"을 붙여 보여 줍니다(고를 수는 있음).
   * 넘기지 않으면 아무 표시도 하지 않습니다.
   */
  addedDays?: number[];
  /**
   * 꽉 차서 더 담을 수 없는 일차. 카드에 "가득"을 붙이고 고를 수 없게 합니다.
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
        {days.map(({ day, date }) => (
          <DayCard
            key={day}
            day={day}
            date={date}
            status={
              fullDays.includes(day)
                ? '가득'
                : addedDays.includes(day)
                  ? '담김'
                  : null
            }
            isSelected={selectedDay === day}
            isDisabled={fullDays.includes(day)}
            // 고른 카드를 다시 누르면 선택을 풉니다.
            onPress={() =>
              setSelectedDay(current => (current === day ? null : day))
            }
          />
        ))}
      </View>
    </FormSheet>
  );
}

type DayCardProps = {
  day: number;
  /** 'YYYY-MM-DD'. 날짜를 정하기 전에는 null */
  date: string | null;
  status: '담김' | '가득' | null;
  isSelected: boolean;
  isDisabled: boolean;
  onPress: () => void;
};

/** 일차 카드 하나: 일차, 날짜, 상태. 이 파일 안에서만 씁니다. */
function DayCard({
  day,
  date,
  status,
  isSelected,
  isDisabled,
  onPress,
}: DayCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected, disabled: isDisabled }}
      disabled={isDisabled}
      onPress={onPress}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.card,
            isDisabled && styles.disabledCard,
            isSelected && styles.selectedCard,
            pressed && styles.pressed,
          ]}
        >
          <AppText
            maxFontSizeMultiplier={CARD_MAX_FONT_SCALE}
            style={[
              styles.day,
              isDisabled && styles.disabledText,
              isSelected && styles.selectedText,
            ]}
          >
            {day}일차
          </AppText>
          {date !== null && (
            <AppText
              maxFontSizeMultiplier={CARD_MAX_FONT_SCALE}
              style={[
                styles.date,
                isDisabled && styles.disabledText,
                isSelected && styles.selectedText,
              ]}
            >
              {date.slice(5).replace('-', '.')}
            </AppText>
          )}
          {status !== null && (
            <AppText
              maxFontSizeMultiplier={CARD_MAX_FONT_SCALE}
              style={[
                styles.status,
                isDisabled && styles.disabledText,
                isSelected && styles.selectedText,
              ]}
            >
              {status}
            </AppText>
          )}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.stroke,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
  },
  selectedCard: { borderColor: Colors.main, backgroundColor: Colors.main },
  disabledCard: { backgroundColor: Colors.background },
  pressed: { opacity: 0.6 },
  day: { fontSize: FontSize.md, fontWeight: '600', color: Colors.text },
  date: { fontSize: FontSize.xs, color: Colors.textSecondary },
  status: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.blue },
  selectedText: { color: Colors.surface },
  disabledText: { color: Colors.textHint },
});
