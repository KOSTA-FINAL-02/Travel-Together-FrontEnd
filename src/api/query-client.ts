import { QueryClient } from '@tanstack/react-query';

import { ApiError } from '@/api/client';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60,
      // 4xx 는 다시 요청해도 결과가 같으므로 재시도하지 않습니다.
      retry: (failureCount, error) =>
        !(
          error instanceof ApiError &&
          error.code >= 40000 &&
          error.code < 50000
        ) && failureCount < 2,
    },
  },
});
