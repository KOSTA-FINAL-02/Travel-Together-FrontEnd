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
  /** true 면 지도가 지금 이 장소를 보고 있어 배경색을 넣습니다. */
  isHighlighted: boolean;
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
  isHighlighted,
  isDisabled,
  onPress,
  onToggleSelect,
  onToggleBookmark,
}: AddPlaceItemProps) {
  return (
    <View
      style={[
        styles.row,
        !isSelectable && styles.textOnly,
        isHighlighted && styles.highlighted,
      ]}
    >
      {isSelectable && (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={`${name} 선택`}
          accessibilityState={{ checked: isSelected, disabled: isDisabled }}
          // 상자 없이 체크박스만 보이므로, 손가락이 닿는 영역은 넉넉히 둡니다.
          // 안드로이드는 부모 밖의 hitSlop 을 받지 않아, 줄 높이 전체와 좌우 여백을 버튼으로 만듭니다.
          style={styles.checkbox}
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
  checkbox: {
    alignSelf: 'stretch',
    justifyContent: 'center',
    paddingLeft: Spacing.md,
    paddingRight: Spacing.sm,
  },
  // 체크박스가 없는 줄도 글자가 화면 끝에 붙지 않게 띄웁니다.
  textOnly: { paddingLeft: Spacing.md },
  // 줄 내용의 위치는 그대로 두고 배경만 바깥으로 넓힙니다.
  highlighted: {
    marginVertical: -Spacing.sm,
    marginRight: -Spacing.sm,
    paddingVertical: Spacing.sm,
    paddingRight: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: Colors.highlight,
  },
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
