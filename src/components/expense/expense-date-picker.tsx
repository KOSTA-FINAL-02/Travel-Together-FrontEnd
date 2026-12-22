import { DateTimePicker } from '@expo/ui/community/datetime-picker';

type ExpenseDatePickerProps = {
  value: Date;
  onChange: (value: Date) => void;
};

/** 지출 날짜 선택. 웹은 expense-date-picker.web.tsx 를 씁니다. */
export function ExpenseDatePicker({ value, onChange }: ExpenseDatePickerProps) {
  return (
    <DateTimePicker
      mode="date"
      display="inline"
      presentation="inline"
      value={value}
      onValueChange={(_event, selected) => onChange(selected)}
    />
  );
}
