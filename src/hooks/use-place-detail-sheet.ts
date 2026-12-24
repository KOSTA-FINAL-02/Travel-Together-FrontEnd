import { useFocusEffect } from 'expo-router';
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

  useFocusEffect(
    useCallback(() => () => closePlaceDetail(), [closePlaceDetail]),
  );
  useEffect(() => () => closePlaceDetail(), [closePlaceDetail]);

  return { openedPlaceId, openPlaceDetail, closePlaceDetail };
}
