import {
  AppleAuthenticationScope,
  isAvailableAsync,
  signInAsync,
} from 'expo-apple-authentication';
import { Platform } from 'react-native';

/** 사용자가 Apple 로그인 창을 닫은 경우의 에러 코드 */
const CANCEL_CODE = 'ERR_REQUEST_CANCELED';

type AppleCredential = {
  /** 서버가 Apple 에 확인하는 코드. 5분 동안 한 번만 쓸 수 있습니다. */
  authorizationCode: string;
  /** Apple 은 처음 로그인할 때만 이름을 줍니다. */
  name: string | null;
};

function getErrorCode(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error
    ? error.code
    : null;
}

/** Apple 로 로그인하고 인증 코드와 이름을 돌려줍니다. 사용자가 취소하면 null 을 돌려줍니다. */
export async function getAppleCredential(): Promise<AppleCredential | null> {
  if (Platform.OS !== 'ios' || !(await isAvailableAsync())) {
    throw new Error('Apple 로그인은 iPhone 과 iPad 에서만 쓸 수 있어요.');
  }

  try {
    const { authorizationCode, fullName } = await signInAsync({
      requestedScopes: [AppleAuthenticationScope.FULL_NAME],
    });
    if (authorizationCode === null) throw new Error('authorizationCode 없음');
    // 한국어 이름 순서(성 + 이름)로 붙입니다. 영문 이름은 띄어 씁니다.
    const familyName = fullName?.familyName ?? '';
    const givenName = fullName?.givenName ?? '';
    const isLatin = /^[\u0000-\u024F]*$/.test(familyName + givenName);
    const name = isLatin
      ? `${givenName} ${familyName}`.trim()
      : familyName + givenName;
    return { authorizationCode, name: name === '' ? null : name };
  } catch (error) {
    const code = getErrorCode(error);
    if (code === CANCEL_CODE) return null;
    // SDK 메시지는 개발자용이라 화면에는 안내 문구만 보여주고, 원인은 로그로 남깁니다.
    console.warn('Apple 로그인 실패', code, error);
    throw new Error('Apple 로그인에 실패했어요. 다시 시도해 주세요.');
  }
}
