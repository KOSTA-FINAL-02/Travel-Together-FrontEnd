import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Input } from '@/components/input';
import { OptionChip } from '@/components/option-chip';
import { FormSheet } from '@/components/form-sheet';
import { Colors, FontSize, Spacing } from '@/constants/theme';

const REVIEW_CHIPS = [
  '풍경이 좋아요',
  '친구랑 좋아요',
  '사진 맛집',
  '사람이 많아요',
  '조용해요',
  '비와도 좋아요',
];
const MAX_REVIEW_LENGTH = 200;

type ReviewSheetProps = {
  placeName: string;
  onSubmit: (content: string, chips: string[]) => void;
  onClose: () => void;
};

export function ReviewSheet({
  placeName,
  onSubmit,
  onClose,
}: ReviewSheetProps) {
  const [selectedChips, setSelectedChips] = useState<string[]>([]);
  const [content, setContent] = useState('');
  const trimmedContent = content.trim();

  function toggleChip(chip: string) {
    setSelectedChips(current =>
      current.includes(chip)
        ? current.filter(item => item !== chip)
        : [...current, chip],
    );
  }

  return (
    <FormSheet
      title={placeName}
      submitTitle="리뷰 등록하기"
      canSubmit={trimmedContent !== ''}
      onSubmit={() => onSubmit(trimmedContent, selectedChips)}
      onClose={onClose}
    >
      <View style={styles.field}>
        <View style={styles.labelRow}>
          <AppText style={styles.label}>어떤 점이 좋았나요?</AppText>
          <AppText style={styles.hint}>선택</AppText>
        </View>
        <View style={styles.chips}>
          {REVIEW_CHIPS.map(chip => (
            <OptionChip
              key={chip}
              label={chip}
              isSelected={selectedChips.includes(chip)}
              onPress={() => toggleChip(chip)}
            />
          ))}
        </View>
      </View>
      <View style={styles.field}>
        <AppText style={styles.label}>한 줄 후기</AppText>
        <Input
          accessibilityLabel="한 줄 후기"
          multiline
          value={content}
          maxLength={MAX_REVIEW_LENGTH}
          placeholder="후기를 입력해주세요"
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
