import { Linking, StyleSheet } from 'react-native';

import { AppText } from '@/components/app-text';
import { PressableScale } from '@/components/pressable-scale';
import { Colors, FontSize } from '@/constants/theme';
import type { PlaceSource } from '@/types/place';

/**
 * 장소 데이터를 제공한 기관. 공공누리는 출처를 적고, 가능하면 출처 사이트로 링크하라고 합니다.
 * 공공누리 유형 마크는 공공기관만 쓰므로 붙이지 않습니다.
 */
const SOURCE_PROVIDERS: Record<PlaceSource, { name: string; url: string }> = {
  TOUR: { name: 'ⓒ한국관광공사', url: 'https://korean.visitkorea.or.kr' },
  VWORLD: { name: '국토교통부 브이월드', url: 'https://www.vworld.kr' },
};

type PlaceSourceCreditProps = {
  source: PlaceSource;
  /** 제공 기관의 사진도 함께 보여 주면 true */
  hasPhoto: boolean;
};

/** 장소 정보의 출처 한 줄. 누르면 제공 기관 사이트를 엽니다. */
export function PlaceSourceCredit({
  source,
  hasPhoto,
}: PlaceSourceCreditProps) {
  const { name, url } = SOURCE_PROVIDERS[source];

  return (
    <PressableScale
      feedback="fade"
      accessibilityRole="link"
      hitSlop={{ top: 12, bottom: 12 }}
      containerStyle={styles.container}
      // 브라우저를 열지 못해도 출처는 글자로 보이므로 따로 안내하지 않습니다.
      onPress={() => void Linking.openURL(url).catch(() => undefined)}
    >
      <AppText style={styles.text}>
        {hasPhoto ? '정보·사진 출처' : '정보 출처'}:{' '}
        <AppText style={[styles.text, styles.link]}>{name}</AppText>
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  container: { alignSelf: 'flex-start' },
  text: { fontSize: FontSize.xs, color: Colors.textSecondary },
  link: { textDecorationLine: 'underline' },
});
