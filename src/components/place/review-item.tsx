import { User } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { CategoryTag } from '@/components/place/category-tag';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import type { Review } from '@/types/place';

type ReviewItemProps = { review: Review };

export function ReviewItem({ review }: ReviewItemProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.author}>
          <View style={styles.avatar}>
            <User size={FontSize.lg} color={Colors.textSecondary} />
          </View>
          <AppText style={styles.name}>{review.member_name}</AppText>
        </View>
        <AppText style={styles.date}>
          {review.created_at.slice(2).replaceAll('-', '.')}
        </AppText>
      </View>
      <AppText style={styles.content}>{review.content}</AppText>
      {review.chips.length > 0 && (
        <View style={styles.chips}>
          {review.chips.map(chip => (
            <CategoryTag key={chip} label={chip} />
          ))}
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
});
