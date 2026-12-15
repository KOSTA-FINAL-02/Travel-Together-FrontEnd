import { fetch } from 'expo/fetch';

import { useAuthStore } from '@/stores/auth-store';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

/** 실패 응답 본문. 서버 설정에 따라 값이 없을 수 있습니다. */
type ErrorResponse = {
  code?: number;
  message?: string;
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
    // 백엔드 로그인은 세션 쿠키 방식이라 웹에서도 쿠키를 주고받아야 합니다.
    credentials: 'include',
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
    throw new ApiError(
      error?.code ?? response.status * 100,
      error?.message ?? '요청을 처리하지 못했습니다.',
    );
  }

  return json as T;
}
