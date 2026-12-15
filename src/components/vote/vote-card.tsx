import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import type { Vote, VoteChoice } from '@/types/vote';

const CHOICES: { value: VoteChoice; label: string }[] = [
  { value: 'AGREE', label: '찬성' },
  { value: 'DISAGREE', label: '반대' },
];

type VoteCardProps = {
  vote: Vote;
  onSelect: (choice: VoteChoice) => void;
};

/** 장소 하나에 대한 찬반 투표. 마감되면 고를 수 없습니다. */
export function VoteCard({ vote, onSelect }: VoteCardProps) {
  const { isClosed, myChoice, place } = vote;

  return (
    <View style={styles.card}>
      <View style={styles.summary}>
        <View style={styles.header}>
          <View style={[styles.badge, isClosed && styles.closedBadge]}>
            <AppText style={styles.badgeText}>{vote.deadlineLabel}</AppText>
          </View>
          <AppText
            style={styles.count}
            accessibilityLabel={`${vote.memberCount}명 중 ${vote.votedCount}명 투표`}
          >
            {vote.votedCount}/{vote.memberCount}
          </AppText>
        </View>
        <AppText style={styles.title}>{vote.title}</AppText>
        {vote.description !== null && (
          <AppText style={styles.sub}>{vote.description}</AppText>
        )}
      </View>

      <View style={styles.place}>
        {/* TODO: 장소 사진이 생기면 바꿉니다. */}
        <View style={styles.image} />
        <View style={styles.placeText}>
          <View style={styles.nameRow}>
            <AppText style={styles.placeName}>{place.name}</AppText>
            <AppText style={styles.meta}>{place.district}</AppText>
          </View>
          <AppText style={styles.meta}>{place.categories.join(' ')}</AppText>
        </View>
      </View>

      <View style={styles.choices}>
        {CHOICES.map(({ value, label }) => {
          const isSelected = myChoice === value;
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected, disabled: isClosed }}
              disabled={isClosed}
              onPress={() => onSelect(value)}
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
                    {label}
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
