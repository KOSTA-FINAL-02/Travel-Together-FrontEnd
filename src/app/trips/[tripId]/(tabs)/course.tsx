import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { KakaoMap, type MapPlace } from '@/components/kakao-map';
import { Colors, FontSize, Spacing } from '@/constants/theme';

// 카카오맵 시험 연결용 가짜 데이터 (정선). 서버 연결 후 TanStack Query 데이터로 바꿉니다.
const MOCK_PLACES: MapPlace[] = [
  {
    id: 1,
    order: 1,
    name: '병방치 스카이워크',
    latitude: 37.3925,
    longitude: 128.6237,
  },
  {
    id: 2,
    order: 2,
    name: '정선 아리랑시장',
    latitude: 37.3807,
    longitude: 128.6608,
  },
  { id: 3, order: 3, name: '화암동굴', latitude: 37.3248, longitude: 128.7662 },
];

export default function CourseScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const [pressedPlaceId, setPressedPlaceId] = useState<number | null>(null);

  const pressedPlace = MOCK_PLACES.find(place => place.id === pressedPlaceId);

  return (
    <View style={styles.screen}>
      <View style={styles.mapArea}>
        <KakaoMap places={MOCK_PLACES} onMarkerPress={setPressedPlaceId} />
      </View>

      {/* 아래쪽만 안전 영역을 피합니다. (안드로이드 하단 바, 아이폰 홈 인디케이터) */}
      <SafeAreaView style={styles.panel} edges={['bottom']}>
        <AppText style={styles.pressedText}>
          {pressedPlace
            ? `눌린 장소: ${pressedPlace.order}. ${pressedPlace.name}`
            : '지도에서 번호 마커를 눌러 보세요.'}
        </AppText>

        <Link
          href={{ pathname: '/trips/[tripId]/course/edit', params: { tripId } }}
          asChild
        >
          <Button title="일정 수정" variant="secondary" />
        </Link>
        <Link
          href={{ pathname: '/trips/[tripId]/course/add', params: { tripId } }}
          asChild
        >
          <Button title="일정 추가" variant="secondary" />
        </Link>
        <Link
          href={{ pathname: '/places/[placeId]', params: { placeId: '1' } }}
          asChild
        >
          <Button title="장소 상세 (예시)" variant="secondary" />
        </Link>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  mapArea: { flex: 1 },
  panel: { padding: Spacing.md, gap: Spacing.sm },
  pressedText: {
    fontSize: FontSize.md,
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
});
