import { DateTimePicker } from '@expo/ui/community/datetime-picker';

type ExpenseDatePickerProps = {
  value: Date | null;
  onChange: (value: Date | null) => void;
};

/** 지출 날짜 선택. 웹은 expense-date-picker.web.tsx 를 씁니다. */
export function ExpenseDatePicker({ value, onChange }: ExpenseDatePickerProps) {
  return (
    <DateTimePicker
      mode="date"
      display="inline"
      presentation="inline"
      // iOS 는 앱의 기본 언어(영어)를 따르므로 한글로 정합니다. 안드로이드는 기기 언어를 따릅니다.
      locale="ko_KR"
      value={value ?? new Date()}
      onValueChange={(_event, selected) => onChange(selected)}
    />
  );
}
