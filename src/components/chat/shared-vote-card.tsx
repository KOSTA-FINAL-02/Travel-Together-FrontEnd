import { Link } from 'expo-router';
import { Vote } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

const ICON_SIZE = 20;

type SharedVoteCardProps = {
  tripId: string;
  voteTitle: string;
};

/** 채팅에 공유된 투표. 버튼을 누르면 투표 목록으로 갑니다. */
export function SharedVoteCard({ tripId, voteTitle }: SharedVoteCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Vote size={ICON_SIZE} color={Colors.textStrong} style={styles.icon} />
        <AppText style={styles.title}>{voteTitle}</AppText>
      </View>
      <Link
        href={{ pathname: '/trips/[tripId]/votes', params: { tripId } }}
        asChild
      >
        <Button title="투표하러 가기" size="sm" accessibilityRole="link" />
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexShrink: 1,
    gap: Spacing.sm + Spacing.xs,
    padding: Spacing.sm + Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.stroke,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  // 제목이 여러 줄이면 아이콘을 첫 줄에 맞춥니다.
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.xs },
  icon: { flexShrink: 0 },
  title: {
    flexShrink: 1,
    fontSize: FontSize.title,
    lineHeight: ICON_SIZE,
    color: Colors.textStrong,
  },
});
