import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { FormSheet } from '@/components/form-sheet';
import { Input } from '@/components/input';
import { OptionChip } from '@/components/option-chip';
import { PressableScale } from '@/components/pressable-scale';
import { getReviewChipIcon } from '@/constants/review-chip';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useReviewChips } from '@/hooks/use-place';
import type { CreateReviewRequest, Review } from '@/types/place';

const MAX_REVIEW_LENGTH = 200;

type ReviewSheetProps = {
  placeName: string;
  categoryId: number;
  /** 있으면 그 리뷰를 고칩니다. 없으면 새로 씁니다. */
  review?: Review;
  isSubmitting: boolean;
  onSubmit: (body: CreateReviewRequest) => void;
  onClose: () => void;
};

export function ReviewSheet({
  placeName,
  categoryId,
  review,
  isSubmitting,
  onSubmit,
  onClose,
}: ReviewSheetProps) {
  const {
    data: chips,
    isError: hasChipsError,
    refetch: refetchChips,
  } = useReviewChips(categoryId);
  const [selectedChipIds, setSelectedChipIds] = useState(
    () => review?.review_chips.map(chip => chip.review_chip_id) ?? [],
  );
  const [content, setContent] = useState(review?.content ?? '');
  const trimmedContent = content.trim();
  const isEditing = review !== undefined;

  function toggleChip(chipId: number) {
    setSelectedChipIds(current =>
      current.includes(chipId)
        ? current.filter(item => item !== chipId)
        : [...current, chipId],
    );
  }

  return (
    <FormSheet
      title={placeName}
      submitTitle={
        isSubmitting
          ? '저장하는 중…'
          : isEditing
            ? '후기 수정하기'
            : '후기 등록하기'
      }
      canSubmit={trimmedContent !== '' && !isSubmitting}
      onSubmit={() =>
        onSubmit({
          content: trimmedContent,
          review_chip_ids: selectedChipIds,
        })
      }
      onClose={onClose}
    >
      <View style={styles.field}>
        <View style={styles.labelRow}>
          <AppText style={styles.label}>어떤 점이 좋았나요?</AppText>
          <AppText style={styles.hint}>선택</AppText>
        </View>
        {chips === undefined ? (
          hasChipsError ? (
            <PressableScale
              feedback="fade"
              accessibilityRole="button"
              onPress={() => void refetchChips()}
            >
              <AppText style={styles.hint}>
                항목을 불러오지 못했어요. 눌러서 다시 불러오기
              </AppText>
            </PressableScale>
          ) : (
            <ActivityIndicator color={Colors.blue} />
          )
        ) : chips.length === 0 ? (
          <AppText style={styles.hint}>고를 수 있는 항목이 없어요.</AppText>
        ) : (
          <View style={styles.chips}>
            {chips.map(chip => (
              <OptionChip
                key={chip.review_chip_id}
                label={chip.label}
                icon={getReviewChipIcon(chip.code)}
                isSelected={selectedChipIds.includes(chip.review_chip_id)}
                onPress={() => toggleChip(chip.review_chip_id)}
              />
            ))}
          </View>
        )}
      </View>
      <View style={styles.field}>
        <AppText style={styles.label}>한 줄 후기</AppText>
        <Input
          accessibilityLabel="한 줄 후기"
          multiline
          value={content}
          maxLength={MAX_REVIEW_LENGTH}
          placeholder="후기를 입력해 주세요"
          textAlignVertical="top"
          style={styles.textarea}
          onChangeText={setContent}
        />
        <AppText style={styles.counter}>
          {content.length}/{MAX_REVIEW_LENGTH}
        </AppText>
      </View>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.sm },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  label: { fontSize: FontSize.body, fontWeight: '600', color: Colors.black },
  hint: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  textarea: { height: 100, paddingTop: Spacing.sm },
  counter: {
    alignSelf: 'flex-end',
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
});
