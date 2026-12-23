import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { Colors, Radius } from '@/constants/theme';

/** 사진을 불러오기 전에 비워 둘 자리의 비율 */
const PLACEHOLDER_RATIO = 16 / 9;

type PlacePhotoProps = {
  uri: string;
  placeName: string;
};

/**
 * 부모 너비에 맞추고 높이는 원본 비율을 따르는 장소 사진.
 * TourAPI 사진에는 변경이 금지된 것(공공누리 3유형)이 있어, 정해진 비율로 자르지 않습니다.
 */
export function PlacePhoto({ uri, placeName }: PlacePhotoProps) {
  const [ratio, setRatio] = useState<number | null>(null);

  return (
    <Image
      accessibilityLabel={`${placeName} 사진`}
      source={{ uri }}
      contentFit="contain"
      onLoad={({ source }) => {
        if (source.width > 0 && source.height > 0) {
          setRatio(source.width / source.height);
        }
      }}
      style={[
        styles.photo,
        ratio === null ? styles.placeholder : { aspectRatio: ratio },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', borderRadius: Radius.card },
  placeholder: {
    aspectRatio: PLACEHOLDER_RATIO,
    backgroundColor: Colors.imagePlaceholder,
  },
});
