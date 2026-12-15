import { useQuery } from '@tanstack/react-query';

import { getRegions } from '@/api/place';

export function useRegions() {
  return useQuery({
    queryKey: ['place', 'regions'],
    queryFn: ({ signal }) => getRegions(signal),
    // 지역 목록은 거의 바뀌지 않으므로 다시 받지 않습니다.
    staleTime: Infinity,
  });
}
