import type { TripListItem } from '@/types/trip';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const DAY_IN_MS = 1000 * 60 * 60 * 24;

/** 'YYYY-MM-DD' 를 기기 시간대의 날짜로 바꿉니다. */
function parseDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function formatDate(value: string) {
  const date = parseDate(value);
  return {
    date: `${date.getMonth() + 1}.${date.getDate()}`,
    weekday: `${WEEKDAYS[date.getDay()]}요일`,
  };
}

/** 여행 요약 카드에 넘길 값. 정하지 않은 날짜와 지난 D-day 는 비웁니다. */
export function getTripSchedule(
  startDate: string | null,
  endDate: string | null,
) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const daysLeft = startDate
    ? Math.round((parseDate(startDate).getTime() - today.getTime()) / DAY_IN_MS)
    : -1;

  return {
    dDay: daysLeft >= 0 ? daysLeft : undefined,
    start: startDate ? formatDate(startDate) : undefined,
    end: endDate ? formatDate(endDate) : undefined,
  };
}

/** 홈에 보여줄 다가오는 여행. 출발이 빠른 순이고, 날짜를 정하지 않은 여행은 뒤에 둡니다. */
export function getUpcomingTrips(trips: TripListItem[]) {
  return trips
    .filter(trip => trip.status === 'UPCOMING')
    .sort((a, b) => {
      if (a.start_date === b.start_date) return a.trip_id - b.trip_id;
      if (a.start_date === null) return 1;
      if (b.start_date === null) return -1;
      return a.start_date < b.start_date ? -1 : 1;
    });
}

/** 지난 여행. 최근에 다녀온 순입니다. */
export function getCompletedTrips(trips: TripListItem[]) {
  return trips
    .filter(trip => trip.status === 'COMPLETED')
    .sort((a, b) => {
      if (a.start_date === b.start_date) return b.trip_id - a.trip_id;
      if (a.start_date === null) return 1;
      if (b.start_date === null) return -1;
      return a.start_date > b.start_date ? -1 : 1;
    });
}
