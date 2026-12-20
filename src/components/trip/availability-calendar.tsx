import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export type Availability = 'ALL' | 'PARTIAL';

type AvailabilityCalendarProps = {
  /** 내가 고른 날짜(YYYY-MM-DD) */
  selectedDates: string[];
  /** 모임원들의 가능 여부. 날짜(YYYY-MM-DD)별 */
  availability: Record<string, Availability>;
  onToggle: (date: string) => void;
  /** 저장 중처럼 날짜를 고를 수 없을 때 */
  isDisabled?: boolean;
};

function toDateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function AvailabilityCalendar({
  selectedDates,
  availability,
  onToggle,
  isDisabled = false,
}: AvailabilityCalendarProps) {
  const [today] = useState(() => new Date());
  /** 이번 달에서 몇 달 뒤를 보고 있는지 */
  const [monthOffset, setMonthOffset] = useState(0);

  const year = today.getFullYear();
  const month = today.getMonth() + monthOffset;
  const firstDay = new Date(year, month, 1);
  const dayCount = new Date(year, month + 1, 0).getDate();
  const todayKey = toDateKey(today);
  const isFirstMonth = monthOffset === 0;

  return (
    <View style={styles.container}>
      <View style={styles.monthRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="이전 달"
          accessibilityState={{ disabled: isFirstMonth }}
          disabled={isFirstMonth}
          hitSlop={Spacing.md}
          onPress={() => setMonthOffset(offset => offset - 1)}
        >
          <ChevronLeft
            size={20}
            color={isFirstMonth ? Colors.border : Colors.text}
          />
        </Pressable>
        <AppText style={styles.month}>
          {firstDay.getFullYear()}년 {firstDay.getMonth() + 1}월
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="다음 달"
          hitSlop={Spacing.md}
          onPress={() => setMonthOffset(offset => offset + 1)}
        >
          <ChevronRight size={20} color={Colors.text} />
        </Pressable>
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
          const isSelected = selectedDates.includes(dateKey);
          const isPast = dateKey < todayKey;

          return (
            <View key={dateKey} style={styles.cell}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${firstDay.getMonth() + 1}월 ${index + 1}일`}
                accessibilityState={{
                  selected: isSelected,
                  disabled: isPast || isDisabled,
                }}
                disabled={isPast || isDisabled}
                onPress={() => onToggle(dateKey)}
                style={[
                  styles.day,
                  status === 'PARTIAL' && styles.partial,
                  status === 'ALL' && styles.all,
                  isSelected && styles.selected,
                  isSelected && status === 'ALL' && styles.selectedOnAll,
                  isPast && styles.past,
                ]}
              >
                <AppText
                  style={[styles.dayText, status === 'ALL' && styles.allText]}
                >
                  {index + 1}
                </AppText>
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
          <View style={[styles.legendBox, styles.selected]} />
          <AppText style={styles.legendText}>내가 고른 날</AppText>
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
  past: { opacity: 0.4 },
  dayText: { fontSize: FontSize.title, fontWeight: '600', color: Colors.text },
  allText: { color: Colors.surface },
  legend: { flexDirection: 'row', gap: Spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  legendBox: { width: 14, height: 14, borderWidth: 2, borderRadius: Radius.xs },
  legendText: { fontSize: FontSize.xs, color: Colors.textSecondary },
});
