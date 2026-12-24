import { router, useLocalSearchParams } from 'expo-router';

import { PlaceDetailContent } from '@/components/place/place-detail-content';
import type { PlaceDetailRequest } from '@/stores/place-detail-store';

/**
 * 장소 상세 화면. 마이페이지·AI 추천처럼 지도가 없는 곳에서 열 때 씁니다.
 * 지도 화면에서는 같은 내용을 바텀시트(PlaceDetailSheet)로 보여 줍니다.
 */
export default function PlaceScreen() {
  const params = useLocalSearchParams<PlaceDetailRequest>();
  return <PlaceDetailContent {...params} onClose={() => router.back()} />;
}
