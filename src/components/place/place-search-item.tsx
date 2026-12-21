import { MapPin } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type PlaceSearchItemProps = {
  name: string;
  detail: string | null;
  address: string;
  /** 지도에서 이 장소가 골라져 있으면 true */
  isHighlighted: boolean;
  /** 줄을 누름: 장소 상세 */
  onPress: () => void;
  /** 오른쪽 핀 버튼: 지도에서 위치 보기 */
  onPressMap: () => void;
};

/** 장소 검색 결과의 한 줄: 이름, 소분류, 주소와 지도에서 보기 버튼 */
export function PlaceSearchItem({
  name,
  detail,
  address,
  isHighlighted,
  onPress,
  onPressMap,
}: PlaceSearchItemProps) {
  return (
    <View style={[styles.row, isHighlighted && styles.highlighted]}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${name} 상세 보기`}
        style={styles.info}
        onPress={onPress}
      >
        {({ pressed }) => (
          <View style={[styles.texts, pressed && styles.pressed]}>
            <View style={styles.titleRow}>
              <AppText style={styles.name} numberOfLines={1}>
                {name}
              </AppText>
              {detail !== null && (
                <AppText style={styles.sub}>{detail}</AppText>
              )}
            </View>
            <AppText style={styles.sub} numberOfLines={1}>
              {address}
            </AppText>
          </View>
        )}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name} 지도에서 보기`}
        accessibilityState={{ selected: isHighlighted }}
        onPress={onPressMap}
      >
        {({ pressed }) => (
          <View style={[styles.mapButton, pressed && styles.pressed]}>
            <MapPin size={FontSize.title} color={Colors.blue} />
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
  },
  info: { flex: 1 },
  texts: { gap: Spacing.sm },
  mapButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
    backgroundColor: Colors.lightBlue,
  },
  highlighted: { backgroundColor: Colors.lightBlue },
  pressed: { opacity: 0.6 },
  titleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    gap: Spacing.sm,
  },
  name: {
    flexShrink: 1,
    fontSize: FontSize.title,
    fontWeight: '600',
    color: Colors.black,
  },
  sub: {
    fontSize: FontSize.xs,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
});
