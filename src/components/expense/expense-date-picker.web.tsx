import type { CSSProperties } from 'react';

import { toDateKey } from '@/components/expense/to-date-key';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type ExpenseDatePickerProps = {
  value: Date | null;
  onChange: (value: Date | null) => void;
};

/** 웹의 지출 날짜 선택. @expo/ui 의 DateTimePicker 는 웹에서 아무것도 그리지 않습니다. */
export function ExpenseDatePicker({ value, onChange }: ExpenseDatePickerProps) {
  return (
    <input
      type="date"
      aria-label="지출 날짜"
      // 연도를 치는 동안의 중간 값이 입력을 덮지 않게 비제어로 둡니다.
      defaultValue={value === null ? '' : toDateKey(value)}
      onChange={event => {
        if (event.target.value === '') {
          onChange(null);
          return;
        }
        // 날짜만 있는 문자열은 UTC 로 읽히므로 시각을 붙입니다.
        const selected = new Date(`${event.target.value}T00:00:00`);
        // 연도를 덜 친 값은 유효하지 않으므로 미선택(null)으로 전달합니다.
        if (selected.getFullYear() >= 1000) {
          onChange(selected);
        } else {
          onChange(null);
        }
      }}
      style={INPUT_STYLE}
    />
  );
}

// DOM 입력창에는 StyleSheet 를 쓸 수 없습니다.
const INPUT_STYLE: CSSProperties = {
  minHeight: 48,
  padding: Spacing.sm,
  border: `1px solid ${Colors.stroke}`,
  borderRadius: Radius.md,
  fontSize: FontSize.title,
  color: Colors.text,
};
