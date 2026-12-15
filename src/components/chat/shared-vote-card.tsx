import { Link } from 'expo-router';
import { Vote } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type SharedVoteCardProps = {
  tripId: string;
  voteTitle: string;
  placeName: string;
  placeCategory: string;
};

/** 채팅에 공유된 투표. 투표 버튼을 누르면 투표 화면으로 갑니다. */
export function SharedVoteCard({
  tripId,
  voteTitle,
  placeName,
  placeCategory,
}: SharedVoteCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Vote size={20} color={Colors.textStrong} />
        <AppText style={styles.title}>{voteTitle}</AppText>
      </View>
      <View style={styles.place}>
        <View style={styles.placeText}>
          <AppText style={styles.placeName}>{placeName}</AppText>
          <AppText style={styles.category}>{placeCategory}</AppText>
        </View>
        <Link
          href={{ pathname: '/trips/[tripId]/votes', params: { tripId } }}
          asChild
        >
          <Pressable accessibilityRole="link">
            {({ pressed }) => (
              <View style={[styles.button, pressed && styles.pressed]}>
                <AppText style={styles.buttonText}>투표</AppText>
              </View>
            )}
          </Pressable>
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexShrink: 1,
    gap: Spacing.sm,
    padding: Spacing.sm + Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.stroke,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  title: {
    flexShrink: 1,
    fontSize: FontSize.title,
    color: Colors.textStrong,
  },
  place: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    backgroundColor: Colors.lightBlue,
  },
  placeText: { flexShrink: 1, gap: Spacing.xs },
  placeName: {
    fontSize: FontSize.title,
    fontWeight: '700',
    color: Colors.black,
  },
  category: {
    fontSize: FontSize.xs,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  button: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
  },
  buttonText: {
    fontSize: FontSize.title,
    fontWeight: '600',
    color: Colors.blue,
  },
  pressed: { opacity: 0.6 },
});
