import { create } from 'zustand';

import {
  isSecureStorageAvailable,
  secureStorage,
} from '@/stores/secure-storage';

const STORAGE_KEY = 'auth';
const STORAGE_RETRY_COUNT = 3;

type Tokens = {
  accessToken: string;
  refreshToken: string;
};

type Auth = Tokens & {
  memberId: number;
  nickname: string;
  /** 켜져 있으면 앱을 다시 켜도 로그인이 유지됩니다. */
  isAutoLogin: boolean;
};

type AuthState = {
  accessToken: string | null;
  /** 액세스 토큰을 다시 받을 때 한 번만 쓸 수 있는 토큰. 재발급은 api/client.ts 가 합니다. */
  refreshToken: string | null;
  memberId: number | null;
  nickname: string | null;
  isAutoLogin: boolean;
  /** 저장된 로그인 정보를 읽는 일이 끝났는지. 끝나기 전에는 로그인 여부를 알 수 없습니다. */
  isHydrated: boolean;
  /** 앱을 켤 때 저장된 로그인 정보를 읽습니다. 깨졌거나 리프레시 토큰이 없는 기록은 지웁니다. */
  hydrate: () => Promise<void>;
  /**
   * 로그인 상태로 바꾸고, 기기에 저장된 기록을 요청에 맞춰 바꿉니다.
   * 자동 로그인이 아니면 이전 계정의 기록을 지워야 하는데, 지우지 못하면 던집니다.
   * 자동 로그인 저장에 실패하면 이번 실행만 로그인되고 isSaved 가 false 입니다.
   */
  setAuth: (auth: Auth) => Promise<{ isSaved: boolean }>;
  /**
   * 새로 발급된 토큰으로 바로 바꾸고, 기기의 기록은 이어서 바꿉니다.
   * 그 사이 로그아웃했거나 계정이 바뀌었으면 바꾸지 않고 false 를 돌려줍니다.
   */
  updateTokens: (memberId: number, tokens: Tokens) => boolean;
  /**
   * 닉네임을 바꾼 뒤 화면과 저장된 기록에 반영합니다.
   * 응답이 오기 전에 계정이 바뀌었으면 아무것도 하지 않습니다.
   */
  updateNickname: (memberId: number, nickname: string) => Promise<void>;
  /**
   * 로그아웃. 기기의 기록까지 지웠으면 true 를 돌려줍니다.
   * 지우지 못하면 false 를 돌려주고, retryPendingErase() 가 나중에 다시 지웁니다.
   */
  clearAuth: () => Promise<boolean>;
  /** 로그아웃 때 지우지 못한 기기의 기록이 있으면 다시 지웁니다. */
  retryPendingErase: () => Promise<void>;
};

const EMPTY_AUTH = {
  accessToken: null,
  refreshToken: null,
  memberId: null,
  nickname: null,
  isAutoLogin: false,
} as const;

// 저장소 읽기·쓰기를 한 줄로 세워, 먼저 시작한 쓰기가 나중 쓰기를 덮지 못하게 합니다.
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task);
  queue = result.catch(() => undefined);
  return result;
}

async function retryStorage(task: () => Promise<void>) {
  let lastError: unknown;
  for (let attempt = 0; attempt < STORAGE_RETRY_COUNT; attempt += 1) {
    try {
      await task();
      return;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

function eraseStored() {
  return retryStorage(() => secureStorage.removeItem(STORAGE_KEY));
}

/** 바뀐 로그인 정보를 기기의 기록에 반영합니다. 자동 로그인이 아니면 저장하지 않습니다. */
function saveCurrent(targetId: number) {
  return enqueue(() =>
    retryStorage(async () => {
      // 그 사이 로그아웃했거나 계정이 바뀌었다면 기록을 만들지 않습니다.
      const { accessToken, refreshToken, memberId, nickname, isAutoLogin } =
        useAuthStore.getState();
      if (memberId !== targetId || !isAutoLogin) return;
      const auth = {
        accessToken,
        refreshToken,
        memberId,
        nickname,
        isAutoLogin,
      };
      await secureStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
    }),
  );
}

function parseStored(raw: string | null): Auth | null {
  if (raw === null) return null;
  try {
    const value = JSON.parse(raw) as Partial<Auth>;
    if (
      typeof value.accessToken !== 'string' ||
      typeof value.refreshToken !== 'string' ||
      typeof value.memberId !== 'number' ||
      typeof value.nickname !== 'string' ||
      value.isAutoLogin !== true
    ) {
      return null;
    }
    return value as Auth;
  } catch {
    return null;
  }
}

let hydration: Promise<void> | null = null;
// 로그아웃 때 기기의 기록을 지우지 못했는지. 앱이 켜져 있는 동안 다시 시도합니다.
let isErasePending = false;

/**
 * 로그인 상태. 자동 로그인을 켠 경우에만 기기에 저장합니다.
 * 로그아웃할 때는 clearAuth() 만 부르면 됩니다. 쿼리 캐시는 query-client.ts 가 함께 비웁니다.
 */
export const useAuthStore = create<AuthState>()((set, get) => ({
  ...EMPTY_AUTH,
  isHydrated: false,

  hydrate: () => {
    hydration ??= (async () => {
      try {
        if (!isSecureStorageAvailable) {
          // 웹은 토큰을 저장하지 않으므로 이전 버전이 남긴 기록만 지웁니다.
          await enqueue(eraseStored).catch(() => undefined);
          return;
        }
        const raw = await enqueue(() => secureStorage.getItem(STORAGE_KEY));
        const stored = parseStored(raw);
        if (stored) {
          set({ ...stored });
        } else if (raw !== null) {
          // 리프레시 토큰이 없거나 읽을 수 없는 기록은 남겨 두지 않습니다.
          await enqueue(eraseStored).catch(() => undefined);
        }
      } catch {
        // 읽지 못하면 로그아웃 상태로 시작합니다.
      } finally {
        set({ isHydrated: true });
      }
    })();
    return hydration;
  },

  setAuth: async requested => {
    // 웹은 자동 로그인을 지원하지 않으므로 항상 이번 실행에서만 로그인합니다.
    const auth = {
      ...requested,
      isAutoLogin: requested.isAutoLogin && isSecureStorageAvailable,
    };
    let isSaved = !auth.isAutoLogin;
    if (auth.isAutoLogin) {
      try {
        await enqueue(() =>
          Promise.resolve(
            secureStorage.setItem(STORAGE_KEY, JSON.stringify(auth)),
          ),
        );
        isSaved = true;
      } catch {
        // 쓰기에 실패했으면 이전 계정의 기록이 남지 않게 지웁니다.
      }
    }
    if (!isSaved || !auth.isAutoLogin) {
      try {
        await enqueue(eraseStored);
      } catch {
        throw new Error(
          '기기에 저장된 이전 로그인 정보를 지우지 못했습니다. 다시 시도해 주세요.',
        );
      }
    }
    isErasePending = false;
    set({ ...auth });
    return { isSaved };
  },

  updateTokens: (targetId, { accessToken, refreshToken }) => {
    if (get().memberId !== targetId) return false;
    set({ accessToken, refreshToken });
    // 저장에 실패하면 다음에 앱을 켤 때 다시 로그인해야 할 뿐입니다.
    void saveCurrent(targetId).catch(() => undefined);
    return true;
  },

  updateNickname: async (targetId, nickname) => {
    if (get().memberId !== targetId) return;
    set({ nickname });
    try {
      await saveCurrent(targetId);
    } catch {
      // 저장에 실패하면 다음에 앱을 켤 때 이전 닉네임이 보일 뿐입니다.
    }
  },

  clearAuth: async () => {
    // 화면은 바로 로그아웃시키고, 기기의 기록은 이어서 지웁니다.
    set({ ...EMPTY_AUTH });
    try {
      await enqueue(eraseStored);
      isErasePending = false;
      return true;
    } catch {
      isErasePending = true;
      return false;
    }
  },

  retryPendingErase: async () => {
    // 그 사이 다시 로그인했다면 지우면 안 됩니다.
    if (!isErasePending || get().accessToken !== null) return;
    try {
      await enqueue(eraseStored);
      isErasePending = false;
    } catch {
      // 다음에 앱이 앞으로 올 때 다시 시도합니다.
    }
  },
}));
