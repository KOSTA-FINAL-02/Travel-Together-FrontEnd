import { Pin } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type BookmarkPlaceItemProps = {
  name: string;
  /** 소분류. 없으면 표시하지 않습니다. */
  detail: string | null;
  address: string;
  /** 이 여행의 코스에 담긴 일차들 */
  days: number[];
  /** 이번에 북마크를 풀었으면 false. 줄은 남고 핀만 비워집니다. */
  isBookmarked: boolean;
  /** 지도에서 이 장소의 마커를 눌렀을 때 강조합니다. */
  isHighlighted: boolean;
  onPress: () => void;
  onToggleBookmark: () => void;
};

/** 북마크 목록의 장소 한 줄: 이름, 소분류, 담긴 일차, 주소, 북마크 핀 */
export function BookmarkPlaceItem({
  name,
  detail,
  address,
  days,
  isBookmarked,
  isHighlighted,
  onPress,
  onToggleBookmark,
}: BookmarkPlaceItemProps) {
  return (
    <View style={[styles.row, isHighlighted && styles.highlighted]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name} 상세 보기`}
        style={styles.info}
        onPress={onPress}
      >
        {({ pressed }) => (
          <View style={[styles.infoBody, pressed && styles.pressed]}>
            <View style={styles.titleRow}>
              <AppText style={styles.name} numberOfLines={1}>
                {name}
              </AppText>
              {detail !== null && (
                <AppText style={styles.sub}>{detail}</AppText>
              )}
              {days.map(day => (
                <View key={day} style={styles.dayBadge}>
                  <AppText style={styles.dayLabel}>{day}일차</AppText>
                </View>
              ))}
            </View>
            <AppText style={styles.sub} numberOfLines={1}>
              {address}
            </AppText>
          </View>
        )}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isBookmarked ? '북마크 해제' : '북마크'}
        accessibilityState={{ selected: isBookmarked }}
        onPress={onToggleBookmark}
      >
        {({ pressed }) => (
          <View style={[styles.pinButton, pressed && styles.pressed]}>
            <Pin
              size={FontSize.title}
              color={Colors.blue}
              fill={isBookmarked ? Colors.blue : 'none'}
            />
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
    padding: Spacing.xs,
    borderRadius: Radius.sm,
  },
  highlighted: { backgroundColor: Colors.highlight },
  info: { flex: 1 },
  infoBody: { gap: Spacing.sm },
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
  dayBadge: {
    paddingHorizontal: Spacing.xs,
    borderRadius: Radius.xs,
    backgroundColor: Colors.main,
  },
  // 피그마는 10px 이지만 테마에 없어, 일정 추가 목록의 배지와 같은 크기를 씁니다.
  dayLabel: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    color: Colors.surface,
  },
  pinButton: {
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm + Spacing.xs,
    borderRadius: Radius.sm,
    backgroundColor: Colors.lightBlue,
  },
  pressed: { opacity: 0.6 },
});
