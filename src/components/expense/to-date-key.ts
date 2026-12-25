/** 기기 시간대의 'YYYY-MM-DD'. toISOString 은 오전 9시 전에 하루 전 날짜가 됩니다. */
export function toDateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}
