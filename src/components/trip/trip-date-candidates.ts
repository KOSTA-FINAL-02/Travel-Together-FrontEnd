import type {
  GetAvailableDatesResponse,
  TripMemberSummary,
} from '@/types/trip';

/** 여행 후보 구간. 시작일과 종료일 모두 YYYY-MM-DD 이고 종료일을 포함합니다. */
export type DateCandidate = {
  start_date: string;
  end_date: string;
};

export type DateCandidates = {
  /** 아직 가능한 날짜를 하나도 고르지 않은 구성원의 닉네임 */
  pendingNicknames: string[];
  /** 날짜를 고른 구성원이 모두 갈 수 있는 duration 일 연속 구간. 빠른 날부터 */
  candidates: DateCandidate[];
};

/** 기기 시간대의 날짜를 YYYY-MM-DD 로 바꿉니다. */
export function toDateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** 'YYYY-MM-DD' 를 기기 시간대의 날짜로 바꿉니다. */
export function parseDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function addDays(value: string, days: number) {
  const date = parseDate(value);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

/** start 에 출발하는 duration 일 여행의 마지막 날 */
export function getEndDate(start: string, duration: number) {
  return addDays(start, duration - 1);
}

/** 5월 3일 ~ 5일 형태의 구간. 달이 다르면 뒤에도 달을 적고, 당일이면 하루만 적습니다. */
export function formatDateRange(start: string, end: string) {
  const startDate = parseDate(start);
  const endDate = parseDate(end);
  const startLabel = `${startDate.getMonth() + 1}월 ${startDate.getDate()}일`;
  if (start === end) return startLabel;
  return start.slice(0, 7) === end.slice(0, 7)
    ? `${startLabel} ~ ${endDate.getDate()}일`
    : `${startLabel} ~ ${endDate.getMonth() + 1}월 ${endDate.getDate()}일`;
}

/**
 * start 에 출발하면 하루라도 못 가는 구성원의 닉네임.
 * 날짜를 하나도 고르지 않은 구성원은 사정을 모르므로 넣지 않습니다. (pendingNicknames 로 따로 안내)
 */
export function getUnavailableNicknames(
  tripMembers: TripMemberSummary[],
  availableDates: GetAvailableDatesResponse,
  start: string,
  duration: number,
) {
  const tripDates = Array.from({ length: duration }, (_, offset) =>
    addDays(start, offset),
  );
  return tripMembers
    .filter(member => {
      const dates =
        availableDates.find(item => item.member_id === member.member_id)
          ?.dates ?? [];
      return dates.length > 0 && !tripDates.every(date => dates.includes(date));
    })
    .map(member => member.nickname);
}

/**
 * 날짜를 고른 구성원이 모두 갈 수 있는 날에서, duration 일 연속인 구간을 모두 찾습니다.
 * 구성원은 가능한 날짜 응답이 아니라 여행의 현재 구성원(tripMembers)입니다.
 * 두 응답을 받은 시점이 달라 새 구성원이 가능한 날짜 응답에 아직 없을 수 있기 때문입니다.
 * 응답에 없거나 날짜를 하나도 고르지 않은 구성원은 빼고 계산하고 pendingNicknames 로 알립니다.
 * 이미 나간 사람의 응답은 계산에서 뺍니다.
 * today 이전에 시작하는 구간은 뺍니다.
 */
export function getDateCandidates(
  tripMembers: TripMemberSummary[],
  availableDates: GetAvailableDatesResponse,
  duration: number,
  today: string,
): DateCandidates {
  const datesByMember = new Map(
    availableDates.map(item => [item.member_id, item.dates]),
  );
  const pendingNicknames: string[] = [];
  const pickedDates: string[][] = [];
  tripMembers.forEach(member => {
    const dates = datesByMember.get(member.member_id) ?? [];
    if (dates.length === 0) pendingNicknames.push(member.nickname);
    else pickedDates.push(dates);
  });
  if (pickedDates.length === 0 || duration < 1) {
    return { pendingNicknames, candidates: [] };
  }

  const [first, ...rest] = pickedDates;
  const others = rest.map(dates => new Set(dates));
  const common = new Set(
    first.filter(date => others.every(set => set.has(date))),
  );

  const candidates: DateCandidate[] = [];
  [...common].sort().forEach(start => {
    if (start < today) return;
    const end = addDays(start, duration - 1);
    const isAllCommon = Array.from({ length: duration }, (_, offset) =>
      addDays(start, offset),
    ).every(date => common.has(date));
    if (isAllCommon) candidates.push({ start_date: start, end_date: end });
  });
  return { pendingNicknames, candidates };
}

/** 오늘 날짜(YYYY-MM-DD). 기기 시간대 기준입니다. */
export function getTodayKey() {
  return toDateKey(new Date());
}
