import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { CategoryTag } from '@/components/place/category-tag';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import type { MyReview } from '@/types/place';

type MyReviewCardProps = {
  review: MyReview;
  onPress: () => void;
};

/** 마이페이지 후기 탭의 한 건: 장소 이름·분류, 작성일, 내용, 고른 칩 */
export function MyReviewCard({ review, onPress }: MyReviewCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="장소 상세를 엽니다"
      onPress={onPress}
    >
      {({ pressed }) => (
        <View style={[styles.card, pressed && styles.pressed]}>
          <View style={styles.header}>
            <View style={styles.place}>
              <AppText style={styles.placeName} numberOfLines={1}>
                {review.place_name}
              </AppText>
              <AppText style={styles.category}>{review.category_name}</AppText>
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
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.md,
    gap: Spacing.sm,
    borderRadius: Radius.card,
    backgroundColor: Colors.surface,
  },
  pressed: { opacity: 0.6 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  place: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.sm,
  },
  placeName: {
    flexShrink: 1,
    fontSize: FontSize.title,
    fontWeight: '700',
    color: Colors.black,
  },
  category: { fontSize: FontSize.sm, color: Colors.textSecondary },
  date: { fontSize: FontSize.body, color: Colors.textSecondary },
  content: { fontSize: FontSize.body, color: Colors.black },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
});
