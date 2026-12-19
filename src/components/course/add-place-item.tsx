import { Pin, Square, SquareCheck } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type AddPlaceItemProps = {
  name: string;
  detail: string | null;
  address: string;
  /** 이미 담긴 일차들 (코스 데이터로 계산) */
  days: number[];
  /**
   * true 면(일차를 고르고 들어옴) 체크박스를 보입니다.
   * false 면(북마크의 [장소 추가]로 들어옴) 북마크 핀만 보입니다.
   * 그때 일차에 담기는 북마크 화면에서 합니다.
   */
  isSelectable: boolean;
  /** 체크박스로 골랐으면 true */
  isSelected: boolean;
  isBookmarked: boolean;
  /** true 면(담는 중) 줄 안의 버튼을 모두 막습니다. */
  isDisabled: boolean;
  onPress: () => void;
  onToggleSelect: () => void;
  onToggleBookmark: () => void;
};

/**
 * 일정 추가 목록의 한 줄: 체크박스(일차가 있을 때만, 왼쪽), 장소 정보, 북마크 핀.
 * 이미 담긴 장소도 다시 고를 수 있습니다(같은 날 중복 허용).
 */
export function AddPlaceItem({
  name,
  detail,
  address,
  days,
  isSelectable,
  isSelected,
  isBookmarked,
  isDisabled,
  onPress,
  onToggleSelect,
  onToggleBookmark,
}: AddPlaceItemProps) {
  return (
    <View style={styles.row}>
      {isSelectable && (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={`${name} 선택`}
          accessibilityState={{ checked: isSelected, disabled: isDisabled }}
          // 상자 없이 체크박스만 보이므로, 손가락이 닿는 영역은 넉넉히 둡니다.
          hitSlop={Spacing.sm}
          disabled={isDisabled}
          onPress={onToggleSelect}
        >
          {({ pressed }) => (
            <View style={pressed && styles.pressed}>
              {isSelected ? (
                <SquareCheck
                  size={FontSize.lg}
                  color={Colors.surface}
                  fill={Colors.blue}
                />
              ) : (
                <Square size={FontSize.lg} color={Colors.textHint} />
              )}
            </View>
          )}
        </Pressable>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name} 상세 보기`}
        accessibilityState={{ disabled: isDisabled }}
        style={styles.info}
        disabled={isDisabled}
        onPress={onPress}
      >
        <View style={styles.titleRow}>
          <AppText style={styles.name} numberOfLines={1}>
            {name}
          </AppText>
          {detail !== null && <AppText style={styles.sub}>{detail}</AppText>}
          {days.map(day => (
            <View key={day} style={styles.dayBadge}>
              <AppText style={styles.dayLabel}>{day}일차</AppText>
            </View>
          ))}
        </View>
        <AppText style={styles.sub} numberOfLines={1}>
          {address}
        </AppText>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isBookmarked ? '북마크 해제' : '북마크'}
        accessibilityState={{ selected: isBookmarked, disabled: isDisabled }}
        disabled={isDisabled}
        onPress={onToggleBookmark}
      >
        {({ pressed }) => (
          <View style={[styles.button, pressed && styles.pressed]}>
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
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  info: { flex: 1, gap: Spacing.sm },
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
  dayLabel: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    color: Colors.surface,
  },
  button: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm + Spacing.xs,
    borderRadius: Radius.sm,
    backgroundColor: Colors.lightBlue,
  },
  pressed: { opacity: 0.6 },
});
