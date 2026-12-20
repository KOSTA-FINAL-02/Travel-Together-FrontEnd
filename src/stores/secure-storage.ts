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

/**
 * 토큰처럼 민감한 값을 저장하는 저장소.
 * 네이티브는 Keychain/Keystore(expo-secure-store)를 쓰고, 웹은 localStorage 를 씁니다.
 * 실패하거나 시간 안에 끝나지 않으면 거부(reject)합니다.
 */
export const secureStorage = {
  getItem: (name: string) =>
    withTimeout(
      Platform.OS === 'web'
        ? Promise.resolve(localStorage.getItem(name))
        : SecureStore.getItemAsync(name),
    ),
  setItem: (name: string, value: string) =>
    withTimeout(
      Platform.OS === 'web'
        ? Promise.resolve(localStorage.setItem(name, value))
        : SecureStore.setItemAsync(name, value),
    ),
  removeItem: (name: string) =>
    withTimeout(
      Platform.OS === 'web'
        ? Promise.resolve(localStorage.removeItem(name))
        : SecureStore.deleteItemAsync(name),
    ),
};
