import { fetch } from 'expo/fetch';

import { ErrorCode } from '@/api/error-code';
import { useAuthStore } from '@/stores/auth-store';
import type { ReissueTokenResponse } from '@/types/member';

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

function isUnauthorized(error: unknown) {
  return error instanceof ApiError && error.code === ErrorCode.UNAUTHORIZED;
}

/**
 * 모든 API 요청은 이 함수를 거칩니다. 성공하면 응답 본문을 돌려줍니다.
 * 액세스 토큰이 만료됐으면 재발급받아 한 번만 다시 보냅니다.
 */
export async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { accessToken, memberId } = useAuthStore.getState();
  try {
    return await send<T>(path, options, accessToken);
  } catch (error) {
    if (accessToken === null || !isUnauthorized(error)) throw error;

    // 서버가 처리하기 전에 거절한 요청이라 다시 보내도 두 번 처리되지 않습니다.
    // 다른 요청이 이미 재발급받았으면 그 토큰을 씁니다.
    if (useAuthStore.getState().accessToken === accessToken) {
      await refreshAuth();
    }
    // 그 사이 로그아웃했거나 계정이 바뀌었으면 이전 계정의 요청을 보내지 않습니다.
    const current = useAuthStore.getState();
    if (current.accessToken === null || current.memberId !== memberId) {
      throw error;
    }
    try {
      return await send<T>(path, options, current.accessToken);
    } catch (retryError) {
      // 새 토큰도 거절되면 로그아웃합니다. (쿼리 캐시는 query-client.ts 가 비웁니다)
      if (
        isUnauthorized(retryError) &&
        useAuthStore.getState().accessToken === current.accessToken
      ) {
        void useAuthStore.getState().clearAuth();
      }
      throw retryError;
    }
  }
}

/** 진행 중인 재발급. 리프레시 토큰은 한 번만 쓸 수 있어 여러 요청이 결과를 함께 씁니다. */
let refreshing: { refreshToken: string; promise: Promise<void> } | null = null;

/**
 * 두 토큰을 새로 받아 로그인 정보를 바꿉니다.
 * 리프레시 토큰이 무효이면 로그아웃하고 UNAUTHORIZED 를 던집니다.
 * 네트워크·서버 오류이면 로그인은 그대로 두고 그 오류를 던집니다.
 */
export function refreshAuth(): Promise<void> {
  const { memberId, refreshToken } = useAuthStore.getState();
  if (memberId === null || refreshToken === null) {
    return Promise.reject(
      new ApiError(ErrorCode.UNAUTHORIZED, '로그인이 필요합니다.'),
    );
  }
  if (refreshing?.refreshToken === refreshToken) return refreshing.promise;

  const promise = reissueToken(memberId, refreshToken).finally(() => {
    if (refreshing?.promise === promise) refreshing = null;
  });
  refreshing = { refreshToken, promise };
  return promise;
}

async function reissueToken(memberId: number, refreshToken: string) {
  let tokens: ReissueTokenResponse;
  try {
    tokens = await send<ReissueTokenResponse>(
      '/members/reissue',
      { method: 'POST', body: { refresh_token: refreshToken } },
      null,
    );
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.code === ErrorCode.INVALID_REFRESH_TOKEN
    ) {
      // 그 사이 다시 로그인했다면 새 세션은 지우지 않습니다.
      if (useAuthStore.getState().refreshToken === refreshToken) {
        void useAuthStore.getState().clearAuth();
      }
      throw new ApiError(ErrorCode.UNAUTHORIZED, error.message);
    }
    throw error;
  }

  const isUpdated = useAuthStore.getState().updateTokens(memberId, {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
  });
  if (!isUpdated) {
    // 재발급 중에 로그아웃했으면 방금 받은 토큰도 서버에서 지웁니다.
    void send(
      '/members/logout',
      { method: 'POST', body: { refresh_token: tokens.refresh_token } },
      null,
    ).catch(() => undefined);
  }
}

async function send<T>(
  path: string,
  { method = 'GET', body, signal }: RequestOptions,
  accessToken: string | null,
): Promise<T> {
  if (!API_URL) {
    throw new Error('.env.local 에 EXPO_PUBLIC_API_URL 을 설정해 주세요.');
  }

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
    throw new ApiError(code, error?.message ?? '요청을 처리하지 못했습니다.');
  }

  // 모든 응답은 { code, message, data } 로 오므로 data 만 돌려줍니다.
  return (json as SuccessResponse<T>).data;
}
