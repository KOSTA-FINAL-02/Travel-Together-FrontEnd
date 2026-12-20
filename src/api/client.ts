import { fetch } from 'expo/fetch';

import { ErrorCode } from '@/api/error-code';
import { useAuthStore } from '@/stores/auth-store';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

/** 실패 응답 본문. 서버 설정에 따라 값이 없을 수 있습니다. */
type ErrorResponse = {
  code?: number;
  message?: string;
};

type SuccessResponse<T> = {
  code: number;
  message: string;
  data: T;
};

export class ApiError extends Error {
  /** 서버 에러 코드(예: 40400). 서버에 연결하지 못하면 0 */
  code: number;

  constructor(code: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
};

/** 모든 API 요청은 이 함수를 거칩니다. 성공하면 응답 본문을 돌려줍니다. */
export async function request<T>(
  path: string,
  { method = 'GET', body, signal }: RequestOptions = {},
): Promise<T> {
  if (!API_URL) {
    throw new Error('.env.local 에 EXPO_PUBLIC_API_URL 을 설정해 주세요.');
  }

  const { accessToken } = useAuthStore.getState();
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const response = await fetch(`${API_URL}/api/v1${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  }).catch((error: unknown) => {
    // 화면을 벗어나 취소된 요청은 그대로 전달합니다.
    if (signal?.aborted) throw error;
    throw new ApiError(0, '서버에 연결할 수 없습니다.');
  });

  const json: unknown = await response.json().catch(() => null);

  if (!response.ok || json === null) {
    const error = json as ErrorResponse | null;
    const code = error?.code ?? response.status * 100;
    // 토큰이 만료됐거나 잘못된 경우 로그아웃합니다. (쿼리 캐시는 query-client.ts 가 비웁니다)
    // 요청을 보낸 뒤 다시 로그인했다면 새 세션은 지우지 않습니다.
    if (
      accessToken &&
      code === ErrorCode.UNAUTHORIZED &&
      useAuthStore.getState().accessToken === accessToken
    ) {
      void useAuthStore.getState().clearAuth();
    }
    throw new ApiError(code, error?.message ?? '요청을 처리하지 못했습니다.');
  }

  // 모든 응답은 { code, message, data } 로 오므로 data 만 돌려줍니다.
  return (json as SuccessResponse<T>).data;
}
