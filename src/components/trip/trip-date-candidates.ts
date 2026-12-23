import type {
  GetAvailableDatesResponse,
  TripMemberSummary,
} from '@/types/trip';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/** 여행 후보 구간. 시작일과 종료일 모두 YYYY-MM-DD 이고 종료일을 포함합니다. */
export type DateCandidate = {
  start_date: string;
  end_date: string;
};

export type DateCandidates = {
  /** 아직 가능한 날짜를 하나도 고르지 않은 구성원의 닉네임 */
  pendingNicknames: string[];
  /** 전원이 갈 수 있는 duration 일 연속 구간. 빠른 날부터 */
  candidates: DateCandidate[];
};

function toDateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** 'YYYY-MM-DD' 를 기기 시간대의 날짜로 바꿉니다. */
function parseDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function addDays(value: string, days: number) {
  const date = parseDate(value);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

/** 5.3(토) 형태의 짧은 날짜 */
export function formatDateLabel(value: string) {
  const date = parseDate(value);
  return `${date.getMonth() + 1}.${date.getDate()}(${WEEKDAYS[date.getDay()]})`;
}

/** 5.3(토) ~ 5.5(월) 형태의 구간. 당일이면 하루만 적습니다. */
export function formatDateRange(start: string, end: string) {
  return start === end
    ? formatDateLabel(start)
    : `${formatDateLabel(start)} ~ ${formatDateLabel(end)}`;
}

/**
 * 모든 구성원이 갈 수 있는 날의 교집합에서, duration 일 연속인 구간을 모두 찾습니다.
 * '전원'은 가능한 날짜 응답이 아니라 여행의 현재 구성원(tripMembers)입니다.
 * 두 응답을 받은 시점이 달라 새 구성원이 가능한 날짜 응답에 아직 없을 수 있기 때문입니다.
 * 응답에 없거나 날짜를 하나도 고르지 않은 구성원이 있으면 후보를 만들지 않습니다.
 * (고르지 않은 사람의 사정을 모르므로) 이미 나간 사람의 응답은 계산에서 뺍니다.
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
  const pendingNicknames = tripMembers
    .filter(member => (datesByMember.get(member.member_id) ?? []).length === 0)
    .map(member => member.nickname);
  if (tripMembers.length === 0 || pendingNicknames.length > 0 || duration < 1) {
    return { pendingNicknames, candidates: [] };
  }

  const [first, ...rest] = tripMembers.map(
    member => datesByMember.get(member.member_id) ?? [],
  );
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
