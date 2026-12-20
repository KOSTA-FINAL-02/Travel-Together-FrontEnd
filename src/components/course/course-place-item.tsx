import { GripVertical, Trash } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useIsActive, useReorderableDrag } from 'react-native-reorderable-list';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';

const ICON_SIZE = FontSize.lg;
/** 번호 동그라미의 지름 */
const BADGE_SIZE = Spacing.lg;
/** 카드 테두리 두께 */
const BORDER_WIDTH = StyleSheet.hairlineWidth;
/** 이어지는 점선의 조각 수(조각 높이·간격은 Spacing.xs) */
const CONNECTOR_DASHES = [0, 1, 2];
/** 점선 조각의 두께 */
const DASH_WIDTH = Spacing.xs / 2;
/** 드래그 목록이 놓은 카드를 제자리로 옮기는 시간(ReorderableList animationDuration 기본값) */
const DROP_ANIMATION_MS = 200;
/** 놓은 뒤 점선이 나타나는 시간 */
const CONNECTOR_FADE_MS = 150;

type CoursePlaceItemProps = {
  /** 하루 전체에서의 순서 번호. 지도 마커 번호와 같습니다. */
  order: number;
  name: string;
  /** 대분류 이름(관광지·음식점 등). 모르는 분류면 표시하지 않습니다. */
  categoryLabel: string | null;
  /** 지도에서 이 장소의 마커를 눌렀거나 이 카드를 눌러 강조합니다. */
  isHighlighted: boolean;
  /** 휴지통을 한 번 눌러 [삭제] 버튼이 나온 상태 */
  isDeleteReady: boolean;
  /** 다른 동작을 처리하는 중이면 끌기·휴지통·삭제를 막습니다. */
  isDisabled: boolean;
  /** 다음 장소로 이어지는 점선을 아래에 그립니다(그날 마지막 장소는 false). */
  hasConnector: boolean;
  /** 짧게 누르기: 지도에서 이 장소를 강조 */
  onPress: () => void;
  /** 길게 누르기: 장소 상세 열기 */
  onLongPress: () => void;
  /** 손잡이를 잡아 끌기 시작할 때 */
  onDragStart: () => void;
  /** 휴지통: [삭제] 버튼으로 바꾸기 */
  onPressTrash: () => void;
  /** [삭제]: 바로 삭제 */
  onConfirmDelete: () => void;
};

/**
 * 일차 목록의 장소 카드: 끌기 손잡이, 번호, 이름·대분류, 휴지통(누르면 [삭제] 버튼)
 * 아래에 다음 장소로 이어지는 점선을 그립니다. (이동 시간·거리는 길찾기 API 가 생기면 넣습니다)
 * 드래그 목록(ReorderableList) 안에서만 쓸 수 있습니다.
 */
export function CoursePlaceItem({
  order,
  name,
  categoryLabel,
  isHighlighted,
  isDeleteReady,
  isDisabled,
  hasConnector,
  onPress,
  onLongPress,
  onDragStart,
  onPressTrash,
  onConfirmDelete,
}: CoursePlaceItemProps) {
  const drag = useReorderableDrag();
  // 끌고 있는 카드에는 점선을 그리지 않습니다. 점선은 카드 사이를 잇는 표시라 카드를 따라다니면 안 됩니다.
  // 자리는 그대로 두어(투명) 끄는 동안 목록 높이가 바뀌지 않게 합니다.
  // 손을 떼면 카드가 제자리로 미끄러지는 동안에도 숨겨 두었다가, 다 놓인 뒤 서서히 보입니다.
  const isActive = useIsActive();
  const connectorOpacity = useSharedValue(1);
  const connectorStyle = useAnimatedStyle(() => ({
    opacity: connectorOpacity.get(),
  }));
  useEffect(() => {
    // React Compiler 와 함께 쓰려면 .value 대신 set()/get() 으로 읽고 씁니다(Reanimated 4).
    connectorOpacity.set(
      isActive
        ? 0
        : withDelay(
            DROP_ANIMATION_MS,
            withTiming(1, { duration: CONNECTOR_FADE_MS }),
          ),
    );
  }, [isActive, connectorOpacity]);

  return (
    <View style={styles.item}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${order}번 ${name}`}
        accessibilityHint="길게 누르면 장소 정보를 열어요"
        onPress={onPress}
        onLongPress={onLongPress}
      >
        {({ pressed }) => (
          <View
            style={[
              styles.card,
              isHighlighted && styles.highlighted,
              pressed && styles.pressed,
            ]}
          >
            {/* 손잡이를 누르는 즉시 끌기 시작합니다. (카드를 문지르면 스크롤) */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="순서 바꾸기"
              hitSlop={Spacing.sm}
              disabled={isDisabled}
              onPressIn={() => {
                onDragStart();
                drag();
              }}
            >
              <GripVertical
                size={ICON_SIZE}
                color={isDisabled ? Colors.border : Colors.textSecondary}
              />
            </Pressable>

            <View style={styles.badge}>
              <AppText style={styles.badgeText}>{order}</AppText>
            </View>

            <View style={styles.texts}>
              <AppText style={styles.name} numberOfLines={1}>
                {name}
              </AppText>
              {categoryLabel !== null && (
                <AppText style={styles.category} numberOfLines={1}>
                  {categoryLabel}
                </AppText>
              )}
            </View>

            {isDeleteReady ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${name} 삭제 확인`}
                disabled={isDisabled}
                onPress={onConfirmDelete}
              >
                {({ pressed: isDeletePressed }) => (
                  <View
                    style={[
                      styles.deleteButton,
                      (isDeletePressed || isDisabled) && styles.pressed,
                    ]}
                  >
                    <AppText style={styles.deleteText}>삭제</AppText>
                  </View>
                )}
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${name} 삭제`}
                hitSlop={Spacing.sm}
                disabled={isDisabled}
                onPress={onPressTrash}
              >
                {({ pressed: isTrashPressed }) => (
                  <View
                    style={(isTrashPressed || isDisabled) && styles.pressed}
                  >
                    <Trash size={ICON_SIZE} color={Colors.textSecondary} />
                  </View>
                )}
              </Pressable>
            )}
          </View>
        )}
      </Pressable>

      {hasConnector && (
        <Animated.View style={[styles.connector, connectorStyle]}>
          {CONNECTOR_DASHES.map(dash => (
            <View key={dash} style={styles.dash} />
          ))}
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // 카드 위 여백: 구간 제목 아래와, 앞 카드의 점선 끝 아래를 같은 간격으로 띄웁니다.
  // (카드 아래 → 점선 시작도 Spacing.xs 라 점선 위아래가 같은 간격이 됩니다)
  item: { paddingTop: Spacing.xs },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    // 위아래 여백을 줄여 한 화면에 카드가 더 보이게 합니다.
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderWidth: BORDER_WIDTH,
    borderColor: Colors.borderLight,
    borderRadius: Radius.card,
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  highlighted: { backgroundColor: Colors.highlight },
  pressed: { opacity: 0.6 },
  badge: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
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
  texts: { flex: 1 },
  name: { fontSize: FontSize.title, fontWeight: '600', color: Colors.text },
  category: { fontSize: FontSize.sm, color: Colors.textSecondary },
  deleteButton: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.sm,
    backgroundColor: Colors.danger,
  },
  deleteText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.surface,
  },
  // 점선은 번호 동그라미의 가운데 아래에 둡니다.
  connector: {
    gap: Spacing.xs,
    // 카드와 점선 사이만 띄우고, 점선 아래는 붙입니다(다음 카드·구간 제목과 간격을 좁게).
    paddingTop: Spacing.xs,
    marginLeft:
      BORDER_WIDTH +
      Spacing.md +
      ICON_SIZE +
      Spacing.sm +
      BADGE_SIZE / 2 -
      DASH_WIDTH / 2,
  },
  dash: {
    width: DASH_WIDTH,
    height: Spacing.xs,
    backgroundColor: Colors.main,
  },
});
