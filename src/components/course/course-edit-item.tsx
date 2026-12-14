import { GripVertical, Trash, Undo2 } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';

const ICON_SIZE = FontSize.lg;

type CourseEditItemProps = {
  name: string;
  /** 소분류. 없으면 표시하지 않습니다. */
  detail: string | null;
  isDeleted: boolean;
  /** 저장 중에는 휴지통·되돌리기를 막습니다. */
  isDisabled?: boolean;
  /** 휴지통 또는 되돌리기를 눌렀을 때 */
  onToggleDelete: () => void;
};

/** 수정 모드의 장소 카드: 드래그 손잡이, 이름·소분류, 휴지통(삭제됨이면 되돌리기) */
export function CourseEditItem({
  name,
  detail,
  isDeleted,
  isDisabled = false,
  onToggleDelete,
}: CourseEditItemProps) {
  return (
    <View style={[styles.card, isDeleted && styles.deletedCard]}>
      {/* 드래그는 다음 단계에서 붙입니다. 지금은 손잡이 모양만 보여 줍니다. */}
      <GripVertical size={ICON_SIZE} color={Colors.textSecondary} />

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
