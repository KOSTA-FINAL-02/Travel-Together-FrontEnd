import { useState } from 'react';
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { AppText } from '@/components/app-text';
import {
  getSelectableHours,
  type VoteDeadline,
} from '@/components/place/vote-deadline';
import { SelectBox } from '@/components/select-box';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { useTodayKey } from '@/hooks/use-today-key';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const WEEK_HEIGHT = 48;
/** 한 번에 보이는 주 수 */
const VISIBLE_WEEKS = 2;
/** 보이는 주의 위아래로 미리 그려 두는 주 수. 1년 치를 한꺼번에 그리지 않게 합니다. */
const BUFFER_WEEKS = 6;

type VoteDeadlinePickerProps = {
  value: VoteDeadline;
  onChange: (value: VoteDeadline) => void;
};

/**
 * 투표 마감 날짜와 시각 선택. 달력은 두 주만 보이고, 스크롤해 오늘부터 1년 뒤까지 고릅니다.
 * 스크롤되는 하단 창 안에 놓여 FlatList 를 쓸 수 없으므로(중첩 오류), 보이는 주 근처만 직접 그립니다.
 */
export function VoteDeadlinePicker({
  value,
  onChange,
}: VoteDeadlinePickerProps) {
  // 자정이 지나면 다시 그려 오늘이 바뀝니다.
  const todayKey = useTodayKey();
  const [year, month, day] = todayKey.split('-').map(Number);
  const today = new Date(year, month - 1, day);
  const lastDate = new Date(year + 1, month - 1, day);
  const firstSunday = new Date(year, month - 1, day - today.getDay());
  const weekCount = getWeekIndex(firstSunday, lastDate) + 1;

  // 고른 날이 처음부터 보이도록 그 주에서 시작합니다. 처음 값은 다시 바꾸지 않습니다.
  const [initialWeek] = useState(() =>
    Math.max(getWeekIndex(firstSunday, value.date) - 1, 0),
  );
  const [topWeek, setTopWeek] = useState(initialWeek);
  // 달이 바뀌는 주는 그 주의 마지막 날(토요일)이 속한 달로 보여 줍니다.
  const shownDate = getDate(firstSunday, topWeek, WEEKDAYS.length - 1);

  const now = new Date();
  const hours = getSelectableHours(value.date, now);

  function handleScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const week = Math.round(event.nativeEvent.contentOffset.y / WEEK_HEIGHT);
    setTopWeek(Math.min(Math.max(week, 0), weekCount - VISIBLE_WEEKS));
  }

  function handleSelectDate(date: Date) {
    const nextHours = getSelectableHours(date, new Date());
    // 화면을 켜 둔 사이 오늘 고를 수 있는 시각이 모두 지났을 수 있습니다.
    if (nextHours.length === 0) return;
    const hour = nextHours.includes(value.hour) ? value.hour : nextHours[0];
    onChange({ date, hour });
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <AppText style={styles.label}>투표 마감</AppText>
        <AppText style={styles.month}>
          {shownDate.getFullYear()}년 {shownDate.getMonth() + 1}월
        </AppText>
      </View>
      <View>
        <View style={styles.week}>
          {WEEKDAYS.map((weekday, index) => (
            <AppText
              key={weekday}
              style={[styles.weekday, index === 0 && styles.sunday]}
            >
              {weekday}
            </AppText>
          ))}
        </View>
        <ScrollView
          nestedScrollEnabled
          keyboardShouldPersistTaps="handled"
          style={styles.calendar}
          contentOffset={{ x: 0, y: initialWeek * WEEK_HEIGHT }}
          snapToInterval={WEEK_HEIGHT}
          decelerationRate="fast"
          scrollEventThrottle={16}
          onScroll={handleScroll}
        >
          {Array.from({ length: weekCount }, (_, week) => {
            const isNear =
              week >= topWeek - BUFFER_WEEKS &&
              week < topWeek + VISIBLE_WEEKS + BUFFER_WEEKS;
            return (
              <View key={week} style={styles.weekRow}>
                {isNear &&
                  WEEKDAYS.map((weekday, index) => {
                    const date = getDate(firstSunday, week, index);
                    const isSelected = date.getTime() === value.date.getTime();
                    const isDisabled =
                      date > lastDate ||
                      getSelectableHours(date, now).length === 0;
                    return (
                      <Pressable
                        key={weekday}
                        accessibilityRole="button"
                        accessibilityLabel={`${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 ${weekday}요일`}
                        accessibilityState={{
                          selected: isSelected,
                          disabled: isDisabled,
                        }}
                        disabled={isDisabled}
                        style={styles.cell}
                        onPress={() => handleSelectDate(date)}
                      >
                        <View
                          style={[
                            styles.day,
                            isDisabled && styles.disabledDay,
                            isSelected && styles.selectedDay,
                          ]}
                        >
                          <AppText
                            style={[
                              styles.dayText,
                              date.getTime() === today.getTime() &&
                                styles.todayText,
                              isDisabled && styles.disabledText,
                              isSelected && styles.selectedText,
                            ]}
                          >
                            {date.getDate()}
                          </AppText>
                        </View>
                      </Pressable>
                    );
                  })}
              </View>
            );
          })}
        </ScrollView>
      </View>
      <SelectBox
        label="마감 시각"
        options={hours.map(hour => ({ value: hour, label: `${hour}시` }))}
        value={value.hour}
        onSelect={hour => onChange({ ...value, hour })}
      />
      <AppText style={styles.summary}>
        {value.date.getFullYear()}년 {value.date.getMonth() + 1}월{' '}
        {value.date.getDate()}일 ({WEEKDAYS[value.date.getDay()]}) {value.hour}
        시에 마감돼요
      </AppText>
    </View>
  );
}

/** 첫 주 일요일에서 week 주, weekday 일 뒤의 날짜 */
function getDate(firstSunday: Date, week: number, weekday: number) {
  return new Date(
    firstSunday.getFullYear(),
    firstSunday.getMonth(),
    firstSunday.getDate() + week * WEEKDAYS.length + weekday,
  );
}

function getWeekIndex(firstSunday: Date, date: Date) {
  const days = Math.round(
    (date.getTime() - firstSunday.getTime()) / 86_400_000,
  );
  return Math.floor(days / WEEKDAYS.length);
}

const styles = StyleSheet.create({
  container: { gap: Spacing.sm },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: { fontSize: FontSize.body, fontWeight: '600', color: Colors.text },
  month: { fontSize: FontSize.body, color: Colors.textSecondary },
  week: { flexDirection: 'row', paddingVertical: Spacing.xs },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  sunday: { color: Colors.danger },
  calendar: { height: WEEK_HEIGHT * VISIBLE_WEEKS, flexGrow: 0 },
  weekRow: { flexDirection: 'row', height: WEEK_HEIGHT },
  cell: { flex: 1, padding: Spacing.xs / 2 },
  day: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
    borderCurve: 'continuous',
    backgroundColor: Colors.background,
  },
  disabledDay: { backgroundColor: Colors.surface },
  selectedDay: { backgroundColor: Colors.blue },
  dayText: { fontSize: FontSize.md, fontWeight: '600', color: Colors.text },
  todayText: { color: Colors.blue },
  disabledText: { color: Colors.border },
  selectedText: { color: Colors.surface },
  summary: { fontSize: FontSize.sm, color: Colors.textSecondary },
});
