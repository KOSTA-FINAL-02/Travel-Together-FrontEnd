import { focusManager } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

/** 앱이 다시 앞으로 올 때 TanStack Query 가 오래된 데이터를 새로 받게 합니다. */
export function useAppStateFocus() {
  useEffect(() => {
    // 웹은 TanStack Query 가 직접 처리합니다.
    if (Platform.OS === 'web') return;

    const subscription = AppState.addEventListener('change', status => {
      focusManager.setFocused(status === 'active');
    });
    return () => subscription.remove();
  }, []);
}
