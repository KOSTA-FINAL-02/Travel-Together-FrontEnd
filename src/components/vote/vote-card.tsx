import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import type { Vote } from '@/types/vote';

type VoteCardProps = {
  vote: Vote;
  /** 이 투표의 투표하기 요청이 끝나지 않았으면 고를 수 없습니다. 모양은 바꾸지 않습니다. */
  isSubmitting: boolean;
  /** 고른 항목의 vote_option_id */
  onSelect: (optionId: number) => void;
};

/**
 * 장소 하나에 대한 찬반 투표. 항목(찬성·반대)은 서버가 준 순서대로 그립니다.
 * 마감되면 고를 수 없고, 내가 고른 항목만 강조합니다.
 */
export function VoteCard({ vote, isSubmitting, onSelect }: VoteCardProps) {
  const { is_ended: isClosed, place } = vote;

  return (
    <View style={styles.card}>
      <View style={styles.summary}>
        <View style={styles.header}>
          <View style={[styles.badge, isClosed && styles.closedBadge]}>
            <AppText style={styles.badgeText}>
              {getDeadlineLabel(vote.end_at, isClosed)}
            </AppText>
          </View>
          <AppText
            style={styles.count}
            accessibilityLabel={`${vote.member_count}명 중 ${vote.participant_count}명 투표`}
          >
            {vote.participant_count}/{vote.member_count}
          </AppText>
        </View>
        <AppText style={styles.title}>{vote.title}</AppText>
        {vote.description !== null && (
          <AppText style={styles.sub}>{vote.description}</AppText>
        )}
      </View>

      {place !== null && (
        <View style={styles.place}>
          {place.thumbnail_url !== null ? (
            <Image
              source={{ uri: place.thumbnail_url }}
              style={styles.image}
              contentFit="cover"
              accessibilityIgnoresInvertColors
            />
          ) : (
            <View style={styles.image} />
          )}
          <View style={styles.placeText}>
            <View style={styles.nameRow}>
              <AppText style={styles.placeName}>{place.place_name}</AppText>
              {place.region_name !== null && (
                <AppText style={styles.meta}>{place.region_name}</AppText>
              )}
            </View>
            {place.category_name !== null && (
              <AppText style={styles.meta}>{place.category_name}</AppText>
            )}
          </View>
        </View>
      )}

      <View style={styles.choices}>
        {vote.options.map(option => {
          const isSelected = option.is_selected;
          return (
            <Pressable
              key={option.vote_option_id}
              accessibilityRole="radio"
              accessibilityState={{
                checked: isSelected,
                disabled: isClosed || isSubmitting,
              }}
              disabled={isClosed || isSubmitting}
              onPress={() => onSelect(option.vote_option_id)}
            >
              {({ pressed }) => (
                <View
                  style={[
                    styles.choice,
                    isSelected &&
                      (isClosed ? styles.closedChoice : styles.selectedChoice),
                    pressed && styles.pressed,
                  ]}
                >
                  <AppText
                    style={[
                      styles.choiceText,
                      isSelected &&
                        (isClosed
                          ? styles.closedChoiceText
                          : styles.selectedChoiceText),
                    ]}
                  >
                    {option.content}
                  </AppText>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/**
 * 마감 배지 글자. 예: 오늘 22시 마감, 내일 22시 30분 마감, 12월 24일 22시 마감
 * endAt 은 시간대 없는 서버 시각(예: 2026-12-24T22:00:00.123456)이라 기기 시간으로 읽습니다.
 */
function getDeadlineLabel(endAt: string, isClosed: boolean) {
  if (isClosed) return '마감';
  // 소수점 아래 6자리처럼 Date 가 읽지 못할 수 있는 부분은 쓰지 않고 앞부분만 읽습니다.
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(endAt);
  if (match === null) return '진행 중';
  const [, year, month, day, hour, minute] = match.map(Number);
  const end = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dayDiff = Math.round((end.getTime() - today.getTime()) / 86_400_000);
  const dateText =
    dayDiff === 0 ? '오늘' : dayDiff === 1 ? '내일' : `${month}월 ${day}일`;
  const timeText = minute === 0 ? `${hour}시` : `${hour}시 ${minute}분`;
  return `${dateText} ${timeText} 마감`;
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.md + Spacing.xs,
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  summary: { gap: Spacing.sm },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.xs,
    backgroundColor: Colors.deadline,
  },
  closedBadge: { backgroundColor: Colors.stroke },
  badgeText: { fontSize: FontSize.xs, fontWeight: '600', color: Colors.navy },
  count: { fontSize: FontSize.body, color: Colors.textSecondary },
  title: { fontSize: FontSize.lg, fontWeight: '600', color: Colors.black },
  sub: { fontSize: FontSize.body, color: Colors.textSecondary },
  place: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  image: {
    width: 60,
    height: 60,
    borderRadius: Radius.md,
    backgroundColor: Colors.imagePlaceholder,
  },
  placeText: { flexShrink: 1, gap: Spacing.sm },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.sm,
  },
  placeName: {
    flexShrink: 1,
    fontSize: FontSize.title,
    fontWeight: '600',
    color: Colors.black,
  },
  meta: {
    fontSize: FontSize.xs,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  choices: { gap: Spacing.xs },
  choice: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.stroke,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
  },
  selectedChoice: {
    borderColor: Colors.blue,
    backgroundColor: Colors.lightBlue,
  },
  closedChoice: { backgroundColor: Colors.main },
  choiceText: {
    fontSize: FontSize.title,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  selectedChoiceText: { color: Colors.navy },
  closedChoiceText: { color: Colors.surface },
  pressed: { opacity: 0.6 },
});
