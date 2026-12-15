import { GripVertical, Trash, Undo2 } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useReorderableDrag } from 'react-native-reorderable-list';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';

const ICON_SIZE = FontSize.lg;

type CourseEditItemProps = {
  name: string;
  /** 소분류. 없으면 표시하지 않습니다. */
  detail: string | null;
  isDeleted: boolean;
  /** 저장 중에는 드래그·휴지통·되돌리기를 막습니다. */
  isDisabled?: boolean;
  /** 휴지통 또는 되돌리기를 눌렀을 때 */
  onToggleDelete: () => void;
};

/**
 * 수정 모드의 장소 카드: 드래그 손잡이, 이름·소분류, 휴지통(삭제됨이면 되돌리기)
 * 드래그 목록(ReorderableList) 안에서만 쓸 수 있습니다.
 */
export function CourseEditItem({
  name,
  detail,
  isDeleted,
  isDisabled = false,
  onToggleDelete,
}: CourseEditItemProps) {
  const drag = useReorderableDrag();
  // 삭제 표시된 장소는 저장할 때 빠지므로 옮길 수 없습니다.
  const canDrag = !isDeleted && !isDisabled;

  return (
    <View style={[styles.card, isDeleted && styles.deletedCard]}>
      {/* 손잡이를 누르는 즉시 끌기 시작합니다. (카드를 문지르면 스크롤) */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="순서 바꾸기"
        hitSlop={Spacing.sm}
        disabled={!canDrag}
        onPressIn={drag}
      >
        <GripVertical
          size={ICON_SIZE}
          color={canDrag ? Colors.textSecondary : Colors.border}
        />
      </Pressable>

      <View style={styles.texts}>
        <AppText
          style={[styles.name, isDeleted && styles.deletedName]}
          numberOfLines={1}
        >
          {name}
        </AppText>
        {isDeleted ? (
          <AppText style={styles.detail}>삭제됨</AppText>
        ) : (
          detail !== null && (
            <AppText style={styles.detail} numberOfLines={1}>
              {detail}
            </AppText>
          )
        )}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isDeleted ? '되돌리기' : '삭제'}
        hitSlop={Spacing.sm}
        disabled={isDisabled}
        onPress={onToggleDelete}
      >
        {({ pressed }) => (
          <View
            style={[styles.action, (pressed || isDisabled) && styles.pressed]}
          >
            {isDeleted ? (
              <>
                <Undo2 size={ICON_SIZE} color={Colors.main} />
                <AppText style={styles.undoText}>되돌리기</AppText>
              </>
            ) : (
              <Trash size={ICON_SIZE} color={Colors.textSecondary} />
            )}
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    marginVertical: Spacing.xs,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  deletedCard: { backgroundColor: Colors.background, boxShadow: 'none' },
  texts: { flex: 1 },
  name: { fontSize: FontSize.title, fontWeight: '600', color: Colors.text },
  deletedName: {
    color: Colors.textSecondary,
    textDecorationLine: 'line-through',
  },
  detail: { fontSize: FontSize.sm, color: Colors.textSecondary },
  action: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  pressed: { opacity: 0.6 },
  undoText: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.main },
});
