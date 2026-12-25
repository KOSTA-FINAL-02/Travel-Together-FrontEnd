import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';

import { secureStorage } from '@/stores/secure-storage';
import type { NotificationType, PushData } from '@/types/notification';

/** app.json 의 expo-notifications defaultChannel 과 같아야 합니다. */
const CHANNEL_ID = 'default';

/** Android 에서 알림 권한을 물은 적이 있는지 적어 두는 이름 */
const ASKED_STORAGE_KEY = 'push-permission-asked';

const NOTIFICATION_TYPES: readonly NotificationType[] = [
  'VOTE_CREATED',
  'EXPENSE_CREATED',
  'SETTLEMENT_COMPLETED',
  'WEATHER_RECOMMENDED',
  'CHAT_MESSAGE',
];

/** 웹과 Expo Go 에서는 푸시를 받을 수 없습니다. */
const isPushAvailable = Platform.OS !== 'web' && !isRunningInExpoGo();

// Expo Go 에서는 불러오기만 해도 경고가 나오므로, 쓸 수 있을 때만 불러옵니다.
function loadNotifications() {
  return import('expo-notifications');
}

function parseId(value: unknown) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/** 푸시에 실려 온 값을 확인합니다. 모르는 종류이거나 여행 id 가 없으면 null 입니다. */
function parsePushData(data: unknown): PushData | null {
  if (typeof data !== 'object' || data === null) return null;
  const value = data as Record<string, unknown>;
  const type = NOTIFICATION_TYPES.find(
    item => item === value.notification_type,
  );
  const tripId = parseId(value.trip_id);
  if (type === undefined || tripId === null) return null;
  return {
    notification_type: type,
    trip_id: tripId,
    notification_id: parseId(value.notification_id),
  };
}

/**
 * 알림 권한을 처음 묻는 것인지 확인합니다. 한 번 거절한 사람에게는 다시 묻지 않습니다.
 * Android 는 물은 적이 없어도 DENIED 를 돌려주므로, 물었다는 기록을 기기에 남겨 구분합니다.
 */
async function checkFirstAsk(isUndetermined: boolean) {
  if (Platform.OS !== 'android') return isUndetermined;
  return (await secureStorage.getItem(ASKED_STORAGE_KEY)) === null;
}

/** 알림 권한을 물었다고 기록합니다. 저장하지 못하면 다음에 앱을 켤 때 다시 물을 뿐입니다. */
async function saveAsked() {
  if (Platform.OS !== 'android') return;
  await secureStorage.setItem(ASKED_STORAGE_KEY, 'true').catch(() => undefined);
}

/**
 * 이 기기의 Expo 푸시 토큰을 돌려줍니다. 알림 권한을 아직 묻지 않았으면 묻습니다.
 * 푸시를 쓸 수 없는 환경이거나 권한이 없으면 null 입니다.
 */
export async function getPushToken(): Promise<string | null> {
  if (!isPushAvailable) return null;
  const Notifications = await loadNotifications();

  // Android 13 이상은 채널이 있어야 권한 창이 뜹니다.
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: '여행 알림',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }

  let permission = await Notifications.getPermissionsAsync();
  const isUndetermined =
    permission.status === Notifications.PermissionStatus.UNDETERMINED;
  if (!permission.granted && (await checkFirstAsk(isUndetermined))) {
    permission = await Notifications.requestPermissionsAsync();
    // 먼저 기록하면 창을 보지 못했는데도 다시 묻지 않을 수 있어, 물은 뒤에 기록합니다.
    await saveAsked();
  }
  if (!permission.granted) return null;

  return (await Notifications.getExpoPushTokenAsync()).data;
}

type PushListeners = {
  /** 앱을 보고 있을 때 푸시가 오면 부릅니다. 배너로 보여 줄지 돌려줍니다. */
  onReceive: (data: PushData | null) => boolean;
  /** 푸시를 누르면 부릅니다. 앱이 꺼져 있었으면 구독할 때 바로 부릅니다. */
  onPress: (data: PushData) => void;
};

/** 푸시 수신과 누름을 구독하고, 해제하는 함수를 돌려줍니다. */
export function subscribePush({ onReceive, onPress }: PushListeners) {
  if (!isPushAvailable) return () => {};
  let isActive = true;
  let removeListener: (() => void) | null = null;

  loadNotifications()
    .then(Notifications => {
      if (!isActive) return;

      Notifications.setNotificationHandler({
        handleNotification: async ({ request }) => {
          const isShown = onReceive(parsePushData(request.content.data));
          return {
            shouldShowBanner: isShown,
            shouldShowList: isShown,
            shouldPlaySound: isShown,
            shouldSetBadge: false,
          };
        },
      });

      // 앱을 연 푸시가 구독에도 다시 올 수 있어, 같은 푸시는 한 번만 처리합니다.
      let handledId: string | null = null;
      const handleResponse = (
        response: ReturnType<typeof Notifications.getLastNotificationResponse>,
      ) => {
        if (response === null) return;
        const { identifier, content } = response.notification.request;
        // 비우지 않으면 앱을 다시 켤 때 이미 연 푸시로 또 이동합니다.
        Notifications.clearLastNotificationResponse();
        if (identifier === handledId) return;
        handledId = identifier;
        const data = parsePushData(content.data);
        if (data !== null) onPress(data);
      };

      const subscription =
        Notifications.addNotificationResponseReceivedListener(handleResponse);
      removeListener = () => subscription.remove();
      handleResponse(Notifications.getLastNotificationResponse());
    })
    .catch((error: unknown) => console.warn('푸시 구독 실패', error));

  return () => {
    isActive = false;
    removeListener?.();
  };
}
