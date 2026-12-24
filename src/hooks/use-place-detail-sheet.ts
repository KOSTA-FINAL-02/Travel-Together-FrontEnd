import { useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useEffect } from 'react';

import { usePlaceDetailStore } from '@/stores/place-detail-store';

/**
 * 지도 화면에서 장소 상세를 바텀시트로 열 때 씁니다.
 * 시트는 앱 전체 위에 그려지므로, 이 화면을 벗어나면(다른 화면·탭) 닫습니다.
 */
export function usePlaceDetailSheet() {
  const openedPlaceId = usePlaceDetailStore(
    state => state.request?.placeId ?? null,
  );
  const openPlaceDetail = usePlaceDetailStore(state => state.openPlaceDetail);
  const closePlaceDetail = usePlaceDetailStore(state => state.closePlaceDetail);

  // focus 는 화면이 다 사라진 뒤에야 바뀌어, 헤더의 뒤로 가기를 누르면 시트만 늦게 남습니다.
  // 화면이 사라지기 시작할 때 닫습니다. 코스 탭처럼 탭 안의 화면은 바깥 스택이 알려 줘 부모까지 듣습니다.
  const navigation = useNavigation();
  useEffect(() => {
    const unsubscribes: (() => void)[] = [];
    let target: typeof navigation | undefined = navigation;
    while (target !== undefined) {
      unsubscribes.push(
        // 스택만 보내는 이벤트라 useNavigation 의 기본 타입에는 없습니다.
        target.addListener('transitionStart' as never, (event: unknown) => {
          if (isClosingTransition(event)) closePlaceDetail();
        }),
      );
      target = target.getParent();
    }
    return () => unsubscribes.forEach(unsubscribe => unsubscribe());
  }, [navigation, closePlaceDetail]);

  useFocusEffect(
    useCallback(() => () => closePlaceDetail(), [closePlaceDetail]),
  );
  useEffect(() => () => closePlaceDetail(), [closePlaceDetail]);

  return { openedPlaceId, openPlaceDetail, closePlaceDetail };
}

function isClosingTransition(event: unknown) {
  return (event as { data?: { closing?: boolean } }).data?.closing === true;
}
