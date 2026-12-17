import { Minus, Pin, Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type AddPlaceItemProps = {
  name: string;
  detail: string | null;
  address: string;
  /** 이미 담긴 일차들 */
  days: number[];
  /**
   * 일차를 고르고 들어온 경우의 일차. 버튼 글자에 씁니다.
   * null 이면(북마크의 [장소 추가]로 들어옴) 일정 추가 버튼을 보이지 않습니다.
   * 그때 일차에 담기는 북마크 줄의 [일정 추가]로 합니다.
   */
  selectedDay: number | null;
  /** 지금 고른 일차에 담겨 있으면 true. 제거 버튼이 뜹니다. */
  isInSelectedDay: boolean;
  isBookmarked: boolean;
  onPress: () => void;
  onAdd: () => void;
  onRemove: () => void;
  onToggleBookmark: () => void;
};

/** 일정 추가 목록의 한 줄: 장소 정보, 일정 추가 버튼(일차가 있을 때만), 북마크 핀 */
export function AddPlaceItem({
  name,
  detail,
  address,
  days,
  selectedDay,
  isInSelectedDay,
  isBookmarked,
  onPress,
  onAdd,
  onRemove,
  onToggleBookmark,
}: AddPlaceItemProps) {
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name} 상세 보기`}
        style={styles.info}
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
      {selectedDay !== null && (
        <Pressable
          accessibilityRole="button"
          onPress={isInSelectedDay ? onRemove : onAdd}
        >
          {({ pressed }) => (
            <View
              style={[
                styles.button,
                isInSelectedDay && styles.removeButton,
                pressed && styles.pressed,
              ]}
            >
              {isInSelectedDay ? (
                <Minus size={FontSize.title} color={Colors.textSecondary} />
              ) : (
                <Plus size={FontSize.title} color={Colors.blue} />
              )}
              <AppText
                style={[
                  styles.buttonLabel,
                  isInSelectedDay && styles.removeLabel,
                ]}
              >
                {isInSelectedDay
                  ? `${selectedDay}일차에서 제거`
                  : `${selectedDay}일차에 추가`}
              </AppText>
            </View>
          )}
        </Pressable>
      )}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm + Spacing.xs,
    borderRadius: Radius.sm,
    backgroundColor: Colors.lightBlue,
  },
  buttonLabel: {
    fontSize: FontSize.body,
    fontWeight: '600',
    color: Colors.blue,
  },
  removeButton: { backgroundColor: Colors.borderLight },
  removeLabel: { color: Colors.textSecondary },
  pressed: { opacity: 0.6 },
});
