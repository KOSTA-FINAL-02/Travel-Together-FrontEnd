import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type CoursePlaceItemProps = {
  /** 하루 전체에서의 순서 번호. 지도 마커 번호와 같습니다. */
  order: number;
  name: string;
  /** 소분류. 없으면 표시하지 않습니다. */
  detail: string | null;
  /** 지도에서 이 장소의 마커를 눌렀을 때 강조합니다. */
  isHighlighted: boolean;
  onPress: () => void;
};

/** 코스 목록의 장소 한 줄: 번호 동그라미, 장소 이름, 소분류 */
export function CoursePlaceItem({
  order,
  name,
  detail,
  isHighlighted,
  onPress,
}: CoursePlaceItemProps) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}>
      {({ pressed }) => (
        <View
          style={[
            styles.row,
            isHighlighted && styles.highlighted,
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.badge}>
            <AppText style={styles.badgeText}>{order}</AppText>
          </View>
          <AppText style={styles.name} numberOfLines={1}>
            {name}
          </AppText>
          {detail !== null && (
            <AppText style={styles.detail} numberOfLines={1}>
              {detail}
            </AppText>
          )}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.sm,
  },
  highlighted: { backgroundColor: Colors.highlight },
  pressed: { opacity: 0.6 },
  badge: {
    width: Spacing.lg,
    height: Spacing.lg,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.main,
  },
  badgeText: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.surface,
  },
  name: {
    flexShrink: 1,
    fontSize: FontSize.title,
    fontWeight: '600',
    color: Colors.text,
  },
  detail: { fontSize: FontSize.sm, color: Colors.textSecondary },
});
