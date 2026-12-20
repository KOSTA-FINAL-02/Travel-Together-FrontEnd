import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** 저장소가 응답하지 않을 때 앱이 멈추지 않도록 기다리는 최대 시간 */
const STORAGE_TIMEOUT_MS = 5000;

function withTimeout<T>(task: Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('저장소가 응답하지 않습니다.')),
      STORAGE_TIMEOUT_MS,
    );
    task.then(
      value => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/** 웹에는 안전한 저장소가 없어, 토큰 같은 값은 웹에 저장하지 않습니다. */
export const isSecureStorageAvailable = Platform.OS !== 'web';

function rejectOnWeb(): Promise<never> {
  return Promise.reject(new Error('웹에서는 안전한 저장소를 쓸 수 없습니다.'));
}

/**
 * 토큰처럼 민감한 값을 저장하는 저장소. 네이티브에서만 Keychain/Keystore(expo-secure-store)를 씁니다.
 * 웹에서는 읽기·쓰기를 거부하고, 이전 버전이 남긴 localStorage 기록을 지우는 삭제만 허용합니다.
 * 실패하거나 시간 안에 끝나지 않으면 거부(reject)합니다.
 */
export const secureStorage = {
  getItem: (name: string) =>
    isSecureStorageAvailable
      ? withTimeout(SecureStore.getItemAsync(name))
      : rejectOnWeb(),
  setItem: (name: string, value: string) =>
    isSecureStorageAvailable
      ? withTimeout(SecureStore.setItemAsync(name, value))
      : rejectOnWeb(),
  removeItem: (name: string) =>
    isSecureStorageAvailable
      ? withTimeout(SecureStore.deleteItemAsync(name))
      : Promise.resolve(localStorage.removeItem(name)),
};
