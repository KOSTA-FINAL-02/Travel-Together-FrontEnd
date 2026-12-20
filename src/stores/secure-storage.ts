import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { StateStorage } from 'zustand/middleware';

/**
 * 토큰처럼 민감한 값을 저장하는 zustand persist 용 저장소.
 * 네이티브는 Keychain/Keystore(expo-secure-store)를 쓰고, 웹은 localStorage 를 씁니다.
 */
export const secureStorage: StateStorage = {
  getItem: name =>
    Platform.OS === 'web'
      ? localStorage.getItem(name)
      : SecureStore.getItemAsync(name),
  setItem: (name, value) => {
    if (Platform.OS === 'web') {
      localStorage.setItem(name, value);
      return;
    }
    return SecureStore.setItemAsync(name, value);
  },
  removeItem: name => {
    if (Platform.OS === 'web') {
      localStorage.removeItem(name);
      return;
    }
    return SecureStore.deleteItemAsync(name);
  },
};
