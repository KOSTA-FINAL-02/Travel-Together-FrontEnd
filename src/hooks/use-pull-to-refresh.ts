import { useState } from 'react';

/**
 * 목록의 "당겨서 새로고침" 표시는 직접 당겼을 때만 보여 줍니다.
 * isRefetching 을 그대로 쓰면 탭에 돌아올 때의 자동 재조회에도 표시가 떠서 화면이 흔들립니다.
 */
export function usePullToRefresh(refetch: () => Promise<unknown>) {
  const [isPulling, setIsPulling] = useState(false);

  const handleRefresh = () => {
    setIsPulling(true);
    void refetch().finally(() => setIsPulling(false));
  };

  return { isPulling, handleRefresh };
}
