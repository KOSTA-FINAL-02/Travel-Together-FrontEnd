import { User } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { CategoryTag } from '@/components/place/category-tag';
import { PressableScale } from '@/components/pressable-scale';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import type { Review } from '@/types/place';

type ReviewItemProps = {
  review: Review;
  /** 내가 쓴 리뷰일 때만 넘깁니다. 각 버튼은 해당 함수가 있을 때만 보입니다. */
  onEdit?: () => void;
  onDelete?: () => void;
  /** 다른 회원이 쓴 리뷰일 때만 넘깁니다. */
  onReport?: () => void;
  onBlock?: () => void;
};

export function ReviewItem({
  review,
  onEdit,
  onDelete,
  onReport,
  onBlock,
}: ReviewItemProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.author}>
          <View style={styles.avatar}>
            <User size={FontSize.lg} color={Colors.textSecondary} />
          </View>
          <AppText style={styles.name}>{review.nickname}</AppText>
        </View>
        <AppText style={styles.date}>
          {review.created_at.slice(2, 10).replaceAll('-', '.')}
        </AppText>
      </View>
      <AppText style={styles.content}>{review.content}</AppText>
      {review.review_chips.length > 0 && (
        <View style={styles.chips}>
          {review.review_chips.map(chip => (
            <CategoryTag key={chip.review_chip_id} label={chip.label} />
          ))}
        </View>
      )}
      {(onEdit || onDelete || onReport || onBlock) && (
        <View style={styles.actions}>
          {onEdit && (
            <PressableScale
              feedback="fade"
              accessibilityRole="button"
              hitSlop={8}
              onPress={onEdit}
            >
              <AppText style={styles.edit}>수정</AppText>
            </PressableScale>
          )}
          {onDelete && (
            <PressableScale
              feedback="fade"
              accessibilityRole="button"
              hitSlop={8}
              onPress={onDelete}
            >
              <AppText style={styles.delete}>삭제</AppText>
            </PressableScale>
          )}
          {onReport && (
            <PressableScale
              feedback="fade"
              accessibilityRole="button"
              accessibilityLabel={`${review.nickname}님의 후기 신고`}
              hitSlop={8}
              onPress={onReport}
            >
              <AppText style={styles.report}>신고</AppText>
            </PressableScale>
          )}
          {onBlock && (
            <PressableScale
              feedback="fade"
              accessibilityRole="button"
              accessibilityLabel={`${review.nickname}님 차단`}
              hitSlop={8}
              onPress={onBlock}
            >
              <AppText style={styles.block}>차단</AppText>
            </PressableScale>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  author: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  avatar: {
    width: 35,
    height: 35,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
    backgroundColor: Colors.background,
  },
  name: { fontSize: FontSize.body, fontWeight: '600', color: Colors.black },
  date: {
    fontSize: FontSize.xs,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  content: { fontSize: FontSize.body, fontWeight: '500', color: Colors.black },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.md,
  },
  edit: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.blue },
  delete: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.danger },
  report: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  block: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.danger },
});
