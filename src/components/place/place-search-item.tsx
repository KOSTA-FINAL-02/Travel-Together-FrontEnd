import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type PlaceSearchItemProps = {
  name: string;
  detail: string | null;
  address: string;
  /** 지도에서 이 장소가 골라져 있으면 true */
  isHighlighted: boolean;
  onPress: () => void;
};

/** 장소 검색 결과의 한 줄: 이름, 소분류, 주소 */
export function PlaceSearchItem({
  name,
  detail,
  address,
  isHighlighted,
  onPress,
}: PlaceSearchItemProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name} 지도에서 보기`}
      accessibilityState={{ selected: isHighlighted }}
      onPress={onPress}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.row,
            isHighlighted && styles.highlighted,
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.titleRow}>
            <AppText style={styles.name} numberOfLines={1}>
              {name}
            </AppText>
            {detail !== null && <AppText style={styles.sub}>{detail}</AppText>}
          </View>
          <AppText style={styles.sub} numberOfLines={1}>
            {address}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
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
