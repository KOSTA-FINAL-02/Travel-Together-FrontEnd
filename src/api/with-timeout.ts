import { ApiError } from '@/api/client';

/**
 * promise 가 ms 안에 끝나지 않으면 onTimeout 을 부르고 실패로 끝냅니다.
 * 먼저 끝나는 쪽의 결과를 씁니다. (목 API 는 취소를 모르지만 여기서 먼저 끝내므로 시험할 수 있습니다)
 */
export function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  message: string,
  onTimeout: () => void,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      onTimeout();
      // 코드 0 은 서버에 연결하지 못했을 때와 같은 연결 문제입니다.
      reject(new ApiError(0, message));
    }, ms);
  });
  // 응답이 먼저 오면 타이머를 지워 뒤늦게 실패하지 않게 합니다.
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
