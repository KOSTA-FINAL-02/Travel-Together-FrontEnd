import { isRunningInExpoGo } from 'expo';
import { Platform, Share } from 'react-native';

const APP_KEY = process.env.EXPO_PUBLIC_KAKAO_NATIVE_APP_KEY;

let initialization: Promise<void> | null = null;

/**
 * 카카오톡 공유로 초대 메시지를 보냅니다. 메시지의 버튼을 누르면 앱의 초대 화면이 열립니다.
 * 카카오 SDK 를 쓸 수 없는 환경(웹, Expo Go, 앱 키 없음)에서는 기본 공유 창을 엽니다.
 */
export async function shareInvite(tripName: string, inviteCode: string) {
  const text = [
    '[Travel Together]',
    `'${tripName}' 여행에 초대받았어요 🧳`,
    '',
    '같이 만드는 여행, 지금 함께해 보세요.',
    `초대 코드: ${inviteCode}`,
  ].join('\n');
  if (Platform.OS === 'web' || isRunningInExpoGo() || !APP_KEY) {
    await Share.share({ message: text });
    return;
  }

  // Expo Go 에는 카카오 네이티브 모듈이 없어, 파일 위에서 import 하지 않습니다.
  const { initializeKakaoSDK } = await import('@react-native-kakao/core');
  const { shareTextTemplate } = await import('@react-native-kakao/share');
  initialization ??= initializeKakaoSDK(APP_KEY).catch((error: unknown) => {
    // 다음에 누를 때 다시 초기화합니다.
    initialization = null;
    throw error;
  });
  await initialization;

  const link = {
    androidExecutionParams: { code: inviteCode },
    iosExecutionParams: { code: inviteCode },
  };
  await shareTextTemplate({
    template: { text, link, buttons: [{ title: '참여하기', link }] },
  });
}
