import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MOCK_VOTES } from '@/api/vote.mock';
import { AppText } from '@/components/app-text';
import { SuggestionCard } from '@/components/vote/suggestion-card';
import { VoteCard } from '@/components/vote/vote-card';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useTrip } from '@/hooks/use-trip';
import type { VoteChoice } from '@/types/vote';

export default function VotesScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { data: trip } = useTrip(tripId);
  const insets = useSafeAreaInsets();
  // TODO: 투표 API 가 연결되면 임시 값 대신 서버의 투표를 보여 줍니다.
  const [votes, setVotes] = useState(MOCK_VOTES);

  const sections = [
    {
      title: '진행중인 투표',
      emptyMessage: '진행 중인 투표가 없어요.',
      data: votes.filter(vote => !vote.isClosed),
    },
    {
      title: '완료된 투표',
      emptyMessage: '완료된 투표가 없어요.',
      data: votes.filter(vote => vote.isClosed),
    },
  ];

  const handleSelect = (voteId: number, choice: VoteChoice) => {
    setVotes(current =>
      current.map(vote =>
        vote.id === voteId
          ? {
              ...vote,
              myChoice: choice,
              // 처음 고를 때만 투표한 사람이 늘어납니다.
              votedCount: vote.votedCount + (vote.myChoice === null ? 1 : 0),
            }
          : vote,
      ),
    );
  };

  // TODO: 제안을 일정에 넣는 API 가 생기면 연결합니다.
  const handleApply = () => {};

  return (
    <>
      <Stack.Screen options={{ title: trip?.trip_name ?? '모임명' }} />
      <SectionList
        style={styles.screen}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + Spacing.md },
        ]}
        sections={sections}
        keyExtractor={vote => String(vote.id)}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <AppText accessibilityRole="header" style={styles.sectionTitle}>
            {section.title}
          </AppText>
        )}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <VoteCard
              vote={item}
              onSelect={choice => handleSelect(item.id, choice)}
            />
            {item.suggestion !== null && (
              <SuggestionCard message={item.suggestion} onApply={handleApply} />
            )}
          </View>
        )}
        renderSectionFooter={({ section }) =>
          section.data.length === 0 ? (
            <AppText style={styles.empty}>{section.emptyMessage}</AppText>
          ) : null
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.md },
  sectionTitle: {
    paddingTop: Spacing.lg,
    paddingHorizontal: Spacing.xs,
    fontSize: FontSize.title,
    fontWeight: '600',
    color: Colors.black,
  },
  item: { gap: Spacing.sm, marginTop: Spacing.sm },
  empty: {
    paddingVertical: Spacing.lg,
    textAlign: 'center',
    fontSize: FontSize.body,
    color: Colors.textSecondary,
  },
});
