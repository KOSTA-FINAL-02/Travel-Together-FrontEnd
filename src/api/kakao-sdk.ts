import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';

const APP_KEY = process.env.EXPO_PUBLIC_KAKAO_NATIVE_APP_KEY;

/** 카카오 SDK 에러 코드. 창을 닫았거나 동의 화면에서 취소한 경우입니다. */
const CANCEL_CODES = ['Cancelled', 'AccessDenied'];

let initialization: Promise<void> | null = null;

function getErrorCode(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error
    ? error.code
    : null;
}

/**
 * 카카오톡(없으면 카카오계정 웹)으로 로그인하고 카카오 액세스 토큰을 돌려줍니다.
 * 사용자가 취소하면 null 을 돌려줍니다.
 */
export async function getKakaoAccessToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    throw new Error('카카오 로그인은 앱에서만 사용할 수 있습니다.');
  }
  if (isRunningInExpoGo()) {
    throw new Error('카카오 로그인은 개발 빌드에서 쓸 수 있습니다.');
  }
  if (!APP_KEY) {
    throw new Error('EXPO_PUBLIC_KAKAO_NATIVE_APP_KEY 를 설정해 주세요.');
  }

  try {
    // Expo Go 에는 카카오 네이티브 모듈이 없어, 파일 위에서 import 하면 앱이 열리지 않습니다.
    const { initializeKakaoSDK } = await import('@react-native-kakao/core');
    const { login } = await import('@react-native-kakao/user');
    initialization ??= initializeKakaoSDK(APP_KEY).catch((error: unknown) => {
      // 다음에 누를 때 다시 초기화합니다.
      initialization = null;
      throw error;
    });
    await initialization;
    const { accessToken } = await login();
    return accessToken;
  } catch (error) {
    const code = getErrorCode(error);
    if (typeof code === 'string' && CANCEL_CODES.includes(code)) return null;
    // SDK 메시지는 개발자용이라 화면에는 안내 문구만 보여주고, 원인은 로그로 남깁니다.
    console.warn('카카오 로그인 실패', code, error);
    throw new Error('카카오 로그인에 실패했습니다. 다시 시도해 주세요.');
  }
}
