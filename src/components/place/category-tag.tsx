import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type CategoryTagProps = { label: string };

/** 대분류, 리뷰 칩처럼 연한 배경의 작은 꼬리표 */
export function CategoryTag({ label }: CategoryTagProps) {
  return (
    <View style={styles.tag}>
      <AppText style={styles.label}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.xs,
    backgroundColor: Colors.highlight,
  },
  label: { fontSize: FontSize.xs, fontWeight: '500', color: Colors.black },
});
