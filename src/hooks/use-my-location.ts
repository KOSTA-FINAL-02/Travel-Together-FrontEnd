import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import type { MapLocation } from '@/components/place-map';

/** 위치를 받는 과정의 상태 */
export type MyLocationStatus = 'loading' | 'granted' | 'denied' | 'error';

type LocateResult =
  { status: 'granted'; location: MapLocation } | { status: 'denied' | 'error' };

/** 위치 권한을 받고 현재 위치를 한 번 읽습니다. */
async function locate(): Promise<LocateResult> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) return { status: 'denied' };
    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return {
      status: 'granted',
      location: {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      },
    };
  } catch {
    return { status: 'error' };
  }
}

/**
 * 앱을 쓰는 동안의 현재 위치를 화면이 열릴 때 한 번 받아 옵니다.
 * refresh()로 다시 받을 수 있고, 권한이 없으면 status 가 'denied'가 됩니다.
 */
export function useMyLocation() {
  const [location, setLocation] = useState<MapLocation | null>(null);
  const [status, setStatus] = useState<MyLocationStatus>('loading');

  function apply(result: LocateResult) {
    setStatus(result.status);
    if (result.status === 'granted') setLocation(result.location);
  }

  useEffect(() => {
    let isCancelled = false;
    void locate().then(result => {
      if (isCancelled) return;
      setStatus(result.status);
      if (result.status === 'granted') setLocation(result.location);
    });
    return () => {
      isCancelled = true;
    };
  }, []);

  // 권한을 거부한 상태에서 설정에서 허용하고 돌아오면 다시 확인합니다.
  useEffect(() => {
    if (status !== 'denied') return;
    let isCancelled = false;
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') return;
      void locate().then(result => {
        if (isCancelled || result.status === 'denied') return;
        setStatus(result.status);
        if (result.status === 'granted') setLocation(result.location);
      });
    });
    return () => {
      isCancelled = true;
      subscription.remove();
    };
  }, [status]);

  /** 위치를 다시 받고, 그 결과 상태를 돌려줍니다. */
  async function refresh() {
    setStatus('loading');
    const result = await locate();
    apply(result);
    return result.status;
  }

  return { location, status, refresh };
}
