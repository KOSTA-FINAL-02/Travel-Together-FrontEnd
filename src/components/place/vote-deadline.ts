/** 투표 마감. date 는 그날 0시, hour 는 0~23시입니다. */
export type VoteDeadline = {
  date: Date;
  hour: number;
};

/** 처음 보여 줄 마감: 7일 뒤 22시 */
const DEFAULT_DAYS = 7;
const DEFAULT_HOUR = 22;
const LAST_HOUR = 23;

export function getDefaultVoteDeadline(): VoteDeadline {
  const now = new Date();
  return {
    date: new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + DEFAULT_DAYS,
    ),
    hour: DEFAULT_HOUR,
  };
}

/** 그날 마감으로 고를 수 있는 시각. 너무 이른 시각은 빼므로 지난 날은 빈 배열입니다. */
export function getSelectableHours(date: Date, now: Date) {
  const earliest = getEarliestDeadline(now);
  return Array.from({ length: LAST_HOUR + 1 }, (_, hour) => hour).filter(
    hour => toDateTime({ date, hour }) >= earliest,
  );
}

/**
 * 고를 수 있는 가장 빠른 마감: 지금을 시 단위로 반올림한 시각의 1시간 뒤.
 * 예: 14:29 → 15시, 14:30 → 16시. 창을 열어 둔 사이 고른 시각이 지나지 않게 여유를 둡니다.
 */
function getEarliestDeadline(now: Date) {
  const roundedHour = now.getHours() + (now.getMinutes() >= 30 ? 1 : 0);
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    roundedHour + 1,
  );
}

/** 서버 형식(시간대 없는 기기 시각)으로 바꿉니다. 예: 2026-12-31T22:00:00 */
export function toVoteEndAt({ date, hour }: VoteDeadline) {
  const month = padTwo(date.getMonth() + 1);
  const day = padTwo(date.getDate());
  return `${date.getFullYear()}-${month}-${day}T${padTwo(hour)}:00:00`;
}

function toDateTime({ date, hour }: VoteDeadline) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour);
}

function padTwo(value: number) {
  return String(value).padStart(2, '0');
}
