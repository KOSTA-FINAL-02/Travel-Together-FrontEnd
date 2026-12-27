import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PressableScale } from '@/components/pressable-scale';
import { MemberDot } from '@/components/trip/member-dot';
import { parseDate, toDateKey } from '@/components/trip/trip-date-candidates';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { useTodayKey } from '@/hooks/use-today-key';
import type { GetAvailableDatesResponse } from '@/types/trip';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const NO_DATES: string[] = [];
/** 갈 수 있는 구성원 점의 지름(px). 테두리 1px 포함 */
const DOT_SIZE = 8;

export type Availability = 'ALL' | 'PARTIAL';

type AvailabilityCalendarProps = {
  /** 내가 고른 날짜(YYYY-MM-DD) */
  selectedDates?: string[];
  /** 모임원들의 가능 여부. 날짜(YYYY-MM-DD)별 */
  availability: Record<string, Availability>;
  /** 구성원들이 갈 수 있는 날짜. 날짜 칸에 구성원마다 점을 찍습니다. */
  memberDates: GetAvailableDatesResponse;
  /** 구성원별 점 색 */
  memberColors: Record<number, string>;
  /** 정하려는 여행 구간. 있으면 내가 고른 날 대신 남색 칸으로 보여 줍니다. */
  range?: { start: string; end: string } | null;
  /** range 가 없을 때 처음 보여 줄 달의 날짜. 없으면 이번 달 */
  initialDate?: string;
  onPressDate: (date: string) => void;
  /** 저장 중처럼 날짜를 고를 수 없을 때 */
  isDisabled?: boolean;
};

/**
 * 구성원들이 갈 수 있는 날을 색으로 보여 주는 한 달 달력.
 * 달을 넘기기 전에는 range 가 시작하는 달이나 initialDate 의 달을 보여 줍니다.
 */
export function AvailabilityCalendar({
  selectedDates = NO_DATES,
  availability,
  memberDates,
  memberColors,
  range,
  initialDate,
  onPressDate,
  isDisabled = false,
}: AvailabilityCalendarProps) {
  const todayKey = useTodayKey();
  const today = parseDate(todayKey);
  /** 직접 넘겨 보고 있는 달의 1일(YYYY-MM-DD). 넘기지 않았으면 null */
  const [movedMonth, setMovedMonth] = useState<string | null>(null);

  const year = today.getFullYear();
  const shownKey = movedMonth ?? range?.start ?? initialDate;
  const shownDate = shownKey === undefined ? today : parseDate(shownKey);
  const shownOffset =
    (shownDate.getFullYear() - year) * 12 +
    shownDate.getMonth() -
    today.getMonth();
  const monthOffset = Math.max(shownOffset, 0);
  const month = today.getMonth() + monthOffset;
  const firstDay = new Date(year, month, 1);
  const dayCount = new Date(year, month + 1, 0).getDate();
  const isFirstMonth = monthOffset === 0;

  return (
    <View style={styles.container}>
      <View style={styles.monthRow}>
        <PressableScale
          feedback="fade"
          accessibilityRole="button"
          accessibilityLabel="이전 달"
          accessibilityState={{ disabled: isFirstMonth }}
          disabled={isFirstMonth}
          hitSlop={Spacing.md}
          onPress={() => setMovedMonth(toDateKey(new Date(year, month - 1, 1)))}
        >
          <ChevronLeft
            size={20}
            color={isFirstMonth ? Colors.border : Colors.text}
          />
        </PressableScale>
        <AppText style={styles.month}>
          {firstDay.getFullYear()}년 {firstDay.getMonth() + 1}월
        </AppText>
        <PressableScale
          feedback="fade"
          accessibilityRole="button"
          accessibilityLabel="다음 달"
          hitSlop={Spacing.md}
          onPress={() => setMovedMonth(toDateKey(new Date(year, month + 1, 1)))}
        >
          <ChevronRight size={20} color={Colors.text} />
        </PressableScale>
      </View>

      <View style={styles.grid}>
        {WEEKDAYS.map((weekday, index) => (
          <View key={weekday} style={styles.cell}>
            <AppText style={[styles.weekday, index === 0 && styles.sunday]}>
              {weekday}
            </AppText>
          </View>
        ))}
        {/* 1일의 요일만큼 빈칸을 둡니다. */}
        {Array.from({ length: firstDay.getDay() }, (_, index) => (
          <View key={`blank-${index}`} style={styles.cell} />
        ))}
        {Array.from({ length: dayCount }, (_, index) => {
          const dateKey = toDateKey(
            new Date(firstDay.getFullYear(), firstDay.getMonth(), index + 1),
          );
          const status = availability[dateKey];
          const dayMembers = memberDates.filter(member =>
            member.dates.includes(dateKey),
          );
          const isSelected = selectedDates.includes(dateKey);
          const isInRange =
            range != null && dateKey >= range.start && dateKey <= range.end;
          const isPast = dateKey < todayKey;

          return (
            <View key={dateKey} style={styles.cell}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={[
                  `${firstDay.getMonth() + 1}월 ${index + 1}일`,
                  ...dayMembers.map(member => `${member.nickname} 가능`),
                ].join(', ')}
                accessibilityState={{
                  selected: isSelected || isInRange,
                  disabled: isPast || isDisabled,
                }}
                disabled={isPast || isDisabled}
                onPress={() => onPressDate(dateKey)}
                style={[
                  styles.day,
                  status === 'PARTIAL' && styles.partial,
                  status === 'ALL' && styles.all,
                  isSelected && styles.selected,
                  isSelected && status === 'ALL' && styles.selectedOnAll,
                  isInRange && styles.range,
                  isPast && styles.past,
                ]}
              >
                <AppText
                  style={[
                    styles.dayText,
                    (status === 'ALL' || isInRange) && styles.whiteText,
                  ]}
                >
                  {index + 1}
                </AppText>
                <View style={styles.dots}>
                  {dayMembers.map((member, memberIndex) => (
                    <View
                      key={member.member_id}
                      style={[
                        styles.dotSlot,
                        memberIndex === dayMembers.length - 1 &&
                          styles.lastDotSlot,
                      ]}
                    >
                      <MemberDot
                        color={memberColors[member.member_id]}
                        size={DOT_SIZE}
                      />
                    </View>
                  ))}
                </View>
              </Pressable>
            </View>
          );
        })}
      </View>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendBox, styles.all]} />
          <AppText style={styles.legendText}>모두 가능</AppText>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendBox, styles.partial]} />
          <AppText style={styles.legendText}>일부 가능</AppText>
        </View>
        <View style={styles.legendItem}>
          <View
            style={[
              styles.legendBox,
              range === undefined ? styles.selected : styles.range,
            ]}
          />
          <AppText style={styles.legendText}>
            {range === undefined ? '내가 고른 날' : '여행 날짜'}
          </AppText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.md },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
  },
  month: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: {
    width: `${100 / WEEKDAYS.length}%`,
    padding: Spacing.xs / 2,
    alignItems: 'center',
  },
  weekday: { fontSize: FontSize.xs, color: Colors.textSecondary },
  sunday: { color: Colors.danger },
  day: {
    width: '100%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.borderLight,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surface,
  },
  partial: { borderColor: Colors.partial, backgroundColor: Colors.partial },
  all: { borderColor: Colors.main, backgroundColor: Colors.main },
  selected: { borderColor: Colors.main },
  // 파란 칸 위에서는 파란 테두리가 안 보여 진한 색을 씁니다.
  selectedOnAll: { borderColor: Colors.brand },
  range: { borderColor: Colors.navy, backgroundColor: Colors.navy },
  past: { opacity: 0.4 },
  // 숫자가 칸 한가운데에 있도록 점은 자리를 차지하지 않고 칸 맨 아래에 놓습니다.
  dots: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: Spacing.xs / 2,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  // 사람이 많으면 자리만 좁혀 점을 겹칩니다. 두 줄이 되면 숫자를 가립니다.
  dotSlot: { width: DOT_SIZE, flexShrink: 1 },
  lastDotSlot: { flexShrink: 0 },
  dayText: { fontSize: FontSize.title, fontWeight: '600', color: Colors.text },
  whiteText: { color: Colors.surface },
  legend: { flexDirection: 'row', gap: Spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  legendBox: { width: 14, height: 14, borderWidth: 2, borderRadius: Radius.xs },
  legendText: { fontSize: FontSize.xs, color: Colors.textSecondary },
});
