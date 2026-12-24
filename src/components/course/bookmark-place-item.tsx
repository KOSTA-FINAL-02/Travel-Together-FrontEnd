import { CalendarCheck, CalendarPlus, Pin } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

/** 일정 추가 버튼 모서리의 "담긴 일차 수" 원의 지름 */
const COUNT_BADGE_SIZE = FontSize.xs + Spacing.xs * 1.5;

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
  /** 다른 장소를 담는 중이면 true. 두 번 담기지 않게 [일정 추가]를 막습니다. */
  isAddDisabled: boolean;
  onPress: () => void;
  onAdd: () => void;
  onToggleBookmark: () => void;
};

/**
 * 북마크 목록의 장소 한 줄: 첫 줄은 이름·소분류, 둘째 줄은 주소. 오른쪽에 일정 추가 버튼, 북마크 핀
 * 담긴 일차는 글자 대신 일정 추가 버튼이 보여 줍니다.
 * 담긴 장소는 버튼이 채워진 달력(체크)으로 바뀌고 모서리에 담긴 일차 수가 뜹니다.
 * 몇 일차인지는 버튼을 눌러 여는 일차 고르기 창에서 확인합니다.
 */
export function BookmarkPlaceItem({
  name,
  detail,
  address,
  days,
  isBookmarked,
  isHighlighted,
  isAddDisabled,
  onPress,
  onAdd,
  onToggleBookmark,
}: BookmarkPlaceItemProps) {
  const isInCourse = days.length > 0;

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
                <AppText style={styles.sub} numberOfLines={1}>
                  {detail}
                </AppText>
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
        accessibilityLabel={
          isInCourse
            ? `${name} 일정 추가, ${days.join(', ')}일차에 담김`
            : `${name} 일정 추가`
        }
        accessibilityState={{ disabled: isAddDisabled }}
        disabled={isAddDisabled}
        onPress={onAdd}
      >
        {({ pressed }) => (
          <View
            style={[
              styles.button,
              isInCourse && styles.addedButton,
              (pressed || isAddDisabled) && styles.pressed,
            ]}
          >
            {isInCourse ? (
              <CalendarCheck size={FontSize.title} color={Colors.surface} />
            ) : (
              <CalendarPlus size={FontSize.title} color={Colors.blue} />
            )}
            {isInCourse && (
              <View style={styles.countBadge}>
                <AppText style={styles.countLabel}>{days.length}</AppText>
              </View>
            )}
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.xs,
    // 강조 배경 안에서 글자가 왼쪽 끝에 붙어 보이지 않게 띄웁니다. (일정 추가 목록과 같은 여백)
    paddingLeft: Spacing.md,
    borderRadius: Radius.sm,
  },
  highlighted: { backgroundColor: Colors.highlight },
  info: { flex: 1 },
  infoBody: { gap: Spacing.xs },
  // 이름이 길면 이름이 먼저 "…"로 줄고, 소분류는 끝까지 보입니다.
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.sm,
  },
  name: {
    flexShrink: 1,
    fontSize: FontSize.title,
    fontWeight: '600',
    color: Colors.black,
  },
  // 소분류와 주소. 소분류는 줄지 않고, 주소는 길면 "…"로 줄어듭니다.
  sub: {
    flexShrink: 0,
    fontSize: FontSize.xs,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  // 일정 추가 목록의 핀 버튼과 같은 모양입니다.
  button: {
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm + Spacing.xs,
    borderRadius: Radius.sm,
    backgroundColor: Colors.lightBlue,
  },
  addedButton: { backgroundColor: Colors.blue },
  // 버튼 오른쪽 위 모서리에 걸쳐 놓습니다. (줄의 안쪽 여백 안에 들어갑니다)
  countBadge: {
    position: 'absolute',
    top: -Spacing.xs,
    right: -Spacing.xs,
    minWidth: COUNT_BADGE_SIZE,
    height: COUNT_BADGE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xs / 2,
    borderWidth: 1,
    borderColor: Colors.blue,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
  },
  countLabel: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.blue,
  },
  pressed: { opacity: 0.6 },
});
