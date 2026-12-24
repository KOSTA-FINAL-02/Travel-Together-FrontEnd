import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { getTodayKey } from '@/components/trip/trip-date-candidates';

/** 자정에 맞춘 타이머가 조금 일찍 울려 아직 어제로 읽히지 않게 두는 여유(ms) */
const MIDNIGHT_MARGIN = 500;

/**
 * 오늘 날짜(YYYY-MM-DD). 화면을 켜 둔 채 자정이 지나면 새 날짜로 바뀝니다.
 * 앱이 뒤에 있으면 타이머가 멈출 수 있어, 앱으로 돌아올 때도 다시 확인합니다.
 */
export function useTodayKey() {
  const [todayKey, setTodayKey] = useState(getTodayKey);

  useEffect(() => {
    const update = () => setTodayKey(getTodayKey());

    const now = new Date();
    const midnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
    );
    const timer = setTimeout(
      update,
      midnight.getTime() - now.getTime() + MIDNIGHT_MARGIN,
    );
    const subscription = AppState.addEventListener('change', status => {
      if (status === 'active') update();
    });

    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [todayKey]);

  return todayKey;
}
