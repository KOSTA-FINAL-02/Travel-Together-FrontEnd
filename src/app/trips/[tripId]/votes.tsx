import { Stack, useLocalSearchParams } from 'expo-router';
import { SectionList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { LoadingScreen } from '@/components/loading-screen';
import { Skeleton } from '@/components/skeleton';
import { VoteCard } from '@/components/vote/vote-card';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useReadNotificationsOnFocus } from '@/hooks/use-notification';
import { useTrip } from '@/hooks/use-trip';
import {
  useCreateVoteChoice,
  usePendingVoteIds,
  useRefreshVotesOnFocus,
  useVotes,
} from '@/hooks/use-vote';
import type { Vote } from '@/types/vote';

export default function VotesScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { data: trip } = useTrip(tripId);
  const insets = useSafeAreaInsets();
  const { data, isPending, refetch } = useVotes(Number(tripId));
  useRefreshVotesOnFocus(Number(tripId));
  useReadNotificationsOnFocus(Number(tripId), 'VOTE_CREATED');
  const { mutate: createVoteChoice } = useCreateVoteChoice(Number(tripId));
  // 요청이 끝나지 않은 투표는 다시 고를 수 없게 막아, 늦게 도착한 요청이 마지막 선택을 덮지 않게 합니다.
  const pendingVoteIds = usePendingVoteIds(Number(tripId));
  // 찬반 투표만 그립니다. 장소 여러 개(PLACE)·자유 항목(FREE) 투표는 화면이 정해지면 보여 줍니다.
  const votes = (data ?? []).filter(vote => vote.vote_type === 'PROS_CONS');

  const sections = [
    {
      title: '진행 중인 투표',
      emptyMessage: '진행 중인 투표가 없어요.',
      data: votes.filter(vote => !vote.is_ended),
    },
    {
      title: '마감된 투표',
      emptyMessage: '마감된 투표가 없어요.',
      data: votes.filter(vote => vote.is_ended),
    },
  ];

  // 이미 고른 항목을 다시 누르면 보내지 않습니다. (서버는 선택을 빈 목록으로 바꿀 수 없습니다)
  const handleSelect = (vote: Vote, optionId: number) => {
    if (vote.is_ended || pendingVoteIds.includes(vote.vote_id)) return;
    const isSelected = vote.options.some(
      option => option.vote_option_id === optionId && option.is_selected,
    );
    if (isSelected) return;
    createVoteChoice({ voteId: vote.vote_id, optionIds: [optionId] });
  };

  // 처음 불러오기에 실패해 보여 줄 투표가 없을 때만 에러 화면을 띄웁니다.
  const renderVotes = () => {
    if (isPending) {
      return (
        <LoadingScreen>
          <Skeleton style={styles.loadingTitle} />
          <Skeleton style={styles.loadingVote} />
          <Skeleton style={styles.loadingVote} />
        </LoadingScreen>
      );
    }
    if (data === undefined) {
      return (
        <View style={styles.center}>
          <AppText style={styles.message}>투표를 불러오지 못했어요.</AppText>
          <Button title="다시 시도" onPress={() => void refetch()} />
        </View>
      );
    }
    return (
      <SectionList
        style={styles.screen}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + Spacing.md },
        ]}
        sections={sections}
        keyExtractor={vote => String(vote.vote_id)}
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
              isSubmitting={pendingVoteIds.includes(item.vote_id)}
              onSelect={optionId => handleSelect(item, optionId)}
            />
          </View>
        )}
        renderSectionFooter={({ section }) =>
          section.data.length === 0 ? (
            <AppText style={styles.empty}>{section.emptyMessage}</AppText>
          ) : null
        }
      />
    );
  };

  return (
    <>
      <Stack.Screen options={{ title: trip?.trip_name ?? '여행' }} />
      {renderVotes()}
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
  loadingTitle: { width: '40%', height: FontSize.xl },
  loadingVote: { height: 180 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.background,
  },
  message: { fontSize: FontSize.body, color: Colors.textSecondary },
  item: { gap: Spacing.sm, marginTop: Spacing.sm },
  empty: {
    paddingVertical: Spacing.lg,
    textAlign: 'center',
    fontSize: FontSize.body,
    color: Colors.textSecondary,
  },
});
