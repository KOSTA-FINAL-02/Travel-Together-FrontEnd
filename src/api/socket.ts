import {
  ActivationState,
  Client,
  ReconnectionTimeMode,
  type IMessage,
  type StompSubscription,
} from '@stomp/stompjs';
import { AppState } from 'react-native';

import { refreshAuth } from '@/api/client';
import { ErrorCode } from '@/api/error-code';
import { useAuthStore } from '@/stores/auth-store';
import { isTokenExpired } from '@/stores/auth-token';
import { useSocketStore } from '@/stores/socket-store';

/**
 * 웹소켓(STOMP) 연결. 앱 전체가 연결 하나를 함께 씁니다.
 * 서버 주소: 연결 /ws, 보내기 /app/..., 받기 /topic/...
 * 나에게만 오는 것: 공통 알림(강퇴 등) /user/queue/errors, 기능별 보내기 실패 /user/queue/{기능}-errors
 *
 * 연결은 holdSocket() 을 부른 곳(여행방)이 하나라도 있고, 앱이 앞에 있고, 로그인했을 때만 유지합니다.
 */

const API_URL = process.env.EXPO_PUBLIC_API_URL;
/** true 면 각 기능이 목 데이터를 쓰므로 실제 서버에 연결하지 않습니다. (api/<도메인>.ts 와 같은 값) */
const USE_MOCK_API = process.env.EXPO_PUBLIC_USE_MOCK_API === 'true';
/**
 * 나에게만 오는 공통 알림. 여행에서 나가기·강퇴(40304) 알림이 옵니다.
 * 보내기 실패는 여기로 오지 않고 기능별 에러 큐(/user/queue/{기능}-errors)로 옵니다.
 */
const ERROR_QUEUE = '/user/queue/errors';
const RECONNECT_DELAY_MS = 1000;
const MAX_RECONNECT_DELAY_MS = 30_000;

/** 서버가 보내는 에러. REST 실패 응답과 같은 { code, message, data } 형식입니다. */
export type SocketError = {
  code: number;
  message: string;
  data: unknown;
};

type Subscriber = {
  destination: string;
  onMessage: (body: unknown) => void;
  /** 연결돼 있을 때만 있습니다. 끊기면 버리고, 다시 연결되면 새로 겁니다. */
  subscription?: StompSubscription;
};

const subscribers = new Set<Subscriber>();
/** isConnectionError: 서버가 연결을 거절한 것이면 true, 나에게 온 에러 큐로 온 것이면 false */
type SocketErrorListener = (
  error: SocketError,
  isConnectionError: boolean,
) => void;

const errorListeners = new Set<SocketErrorListener>();
let holdCount = 0;
/** 지금 연결에 쓴 토큰. 서버가 40101로 거절했을 때 그 사이 토큰이 바뀌었는지 가립니다. */
let connectionToken: string | null = null;
let isAppActive = AppState.currentState !== 'background';

const client = new Client({
  // http(s)://... → ws(s)://.../ws
  brokerURL: API_URL ? `${API_URL.replace(/^http/, 'ws')}/ws` : undefined,
  reconnectDelay: RECONNECT_DELAY_MS,
  reconnectTimeMode: ReconnectionTimeMode.EXPONENTIAL,
  maxReconnectDelay: MAX_RECONNECT_DELAY_MS,
  // RN 의 WebSocket 은 STOMP 프레임 끝의 NULL 문자를 잘라 먹을 수 있어 보정합니다.
  appendMissingNULLonIncoming: true,
  forceBinaryWSFrames: true,
});

// 연결할 때마다(다시 연결 포함) 그때의 토큰을 담습니다. 만료됐으면 먼저 재발급받습니다.
client.beforeConnect = async () => {
  let { accessToken } = useAuthStore.getState();
  if (accessToken && isTokenExpired(accessToken)) {
    // 네트워크 오류로 실패하면 이전 토큰으로 이어 갑니다. 연결도 실패해 잠시 뒤 다시 시도합니다.
    await refreshAuth().catch(() => undefined);
    ({ accessToken } = useAuthStore.getState());
  }
  if (!accessToken) {
    await stopClient();
    return;
  }
  connectionToken = accessToken;
  client.connectHeaders = { Authorization: `Bearer ${accessToken}` };
  useSocketStore.getState().setStatus('CONNECTING');
};

client.onConnect = () => {
  useSocketStore.getState().setStatus('CONNECTED');
  client.subscribe(ERROR_QUEUE, message => {
    const error = parseBody(message);
    if (isSocketError(error))
      errorListeners.forEach(listener => listener(error, false));
  });
  subscribers.forEach(subscribe);
};

client.onWebSocketClose = () => {
  // 끊긴 연결의 구독은 쓸 수 없습니다. 다시 연결되면 onConnect 에서 새로 겁니다.
  subscribers.forEach(subscriber => {
    subscriber.subscription = undefined;
  });
  useSocketStore
    .getState()
    .setStatus(client.active ? 'CONNECTING' : 'DISCONNECTED');
};

// 서버가 연결을 거절했습니다. (CONNECT 인증 실패, 허용되지 않은 구독 등) 서버는 이어서 연결을 끊습니다.
client.onStompError = frame => {
  const code = Number(frame.headers.code);
  const { accessToken } = useAuthStore.getState();
  // 토큰이 만료됐거나 잘못됐으면 재발급받습니다. 끊긴 연결은 새 토큰으로 다시 연결됩니다.
  // 리프레시 토큰도 무효이면 refreshAuth() 가 로그아웃합니다.
  if (code === ErrorCode.UNAUTHORIZED) {
    if (accessToken && accessToken === connectionToken) {
      void refreshAuth().catch(() => undefined);
    }
    return;
  }
  const error = {
    code: Number.isNaN(code) ? 0 : code,
    message: frame.headers.message ?? '연결에 실패했습니다.',
    data: null,
  };
  errorListeners.forEach(listener => listener(error, true));
};

/** 연결해야 하는 상태면 연결하고, 아니면 끊습니다. */
function syncConnection() {
  const isLoggedIn = useAuthStore.getState().accessToken !== null;
  if (holdCount > 0 && isAppActive && isLoggedIn && API_URL && !USE_MOCK_API) {
    client.activate();
  } else if (client.state !== ActivationState.INACTIVE) {
    // 끊는 중(DEACTIVATING)에는 client.active 가 false 지만, 그 사이 activate() 가
    // "끊고 나서 다시 연결"을 예약했을 수 있으므로 여기서도 다시 끊어 예약을 취소합니다.
    void stopClient();
  }
}

async function stopClient() {
  // 서버 답(RECEIPT)을 기다리지 않고 바로 끊습니다.
  // 네트워크가 죽어 있으면 답이 오지 않아 끊기가 끝나지 않을 수 있습니다.
  await client.deactivate({ force: true });
  // 끊기를 기다리는 사이 다시 연결이 시작됐다면 그 연결의 상태를 덮어쓰지 않습니다.
  if (client.state === ActivationState.INACTIVE) {
    useSocketStore.getState().setStatus('DISCONNECTED');
  }
}

function subscribe(subscriber: Subscriber) {
  subscriber.subscription = client.subscribe(
    subscriber.destination,
    message => {
      const body = parseBody(message);
      if (body !== undefined) subscriber.onMessage(body);
    },
  );
}

function parseBody(message: IMessage): unknown {
  try {
    return JSON.parse(message.body) as unknown;
  } catch {
    return undefined;
  }
}

/** 서버가 보내는 에러 형식({ code, message, data })인지 확인합니다. */
export function isSocketError(value: unknown): value is SocketError {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { code?: unknown }).code === 'number'
  );
}

// 앱이 백그라운드로 가면 끊고, 앞으로 돌아오면 다시 연결합니다.
// iOS 의 inactive(알림 센터를 내린 순간 등)에는 끊지 않습니다.
AppState.addEventListener('change', status => {
  isAppActive = status !== 'background';
  syncConnection();
});

// 로그아웃하면 끊고, 다른 계정으로 바뀌면 새 토큰으로 다시 연결합니다.
// 토큰만 재발급됐으면 그대로 둡니다. 서버는 연결할 때만 토큰을 확인합니다.
useAuthStore.subscribe((state, previousState) => {
  if (state.memberId === previousState.memberId) return;
  void stopClient().then(syncConnection);
});

/**
 * 연결을 유지해 달라고 요청합니다. 돌려준 함수를 부르면 요청을 거둡니다.
 * 요청한 곳이 모두 거두면 연결을 끊습니다.
 */
export function holdSocket() {
  holdCount += 1;
  syncConnection();
  let isReleased = false;
  return () => {
    if (isReleased) return;
    isReleased = true;
    holdCount -= 1;
    syncConnection();
  };
}

/**
 * destination 을 구독합니다. 받은 JSON 본문을 onMessage 로 넘깁니다.
 * 아직 연결 전이거나 다시 연결되면 그때 겁니다. 돌려준 함수를 부르면 구독을 해제합니다.
 */
export function subscribeSocket<T>(
  destination: string,
  onMessage: (body: T) => void,
) {
  const subscriber: Subscriber = {
    destination,
    onMessage: body => onMessage(body as T),
  };
  subscribers.add(subscriber);
  if (client.connected) subscribe(subscriber);
  return () => {
    subscribers.delete(subscriber);
    if (client.connected) subscriber.subscription?.unsubscribe();
    subscriber.subscription = undefined;
  };
}

/**
 * destination 으로 body 를 JSON 으로 보냅니다. 연결돼 있지 않으면 보내지 않고 false 를 돌려줍니다.
 * 보내기 실패는 서버가 그 기능의 에러 큐(/user/queue/{기능}-errors)로 알려 줍니다.
 */
export function publishSocket(destination: string, body: unknown) {
  if (!client.connected) return false;
  client.publish({ destination, body: JSON.stringify(body) });
  return true;
}

/** 나에게 온 공통 알림(/user/queue/errors)과 서버의 연결 거절을 받습니다. 돌려준 함수를 부르면 그만 받습니다. */
export function subscribeSocketErrors(listener: SocketErrorListener) {
  errorListeners.add(listener);
  return () => {
    errorListeners.delete(listener);
  };
}
