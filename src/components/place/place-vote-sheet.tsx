import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Input } from '@/components/input';
import { FormSheet } from '@/components/form-sheet';
import {
  getDefaultVoteDeadline,
  toVoteEndAt,
} from '@/components/place/vote-deadline';
import { VoteDeadlinePicker } from '@/components/place/vote-deadline-picker';
import { Spacing } from '@/constants/theme';

/** 하단 창에 입력한 값. 앞뒤 공백은 지운 값입니다. */
export type PlaceVoteInput = {
  title: string;
  description: string;
  /** 마감 시각. 서버 형식입니다. 예: 2026-12-31T22:00:00 */
  endAt: string;
};

type PlaceVoteSheetProps = {
  placeName: string;
  detail: string | null;
  /** 투표를 올리는 중이면 버튼을 막습니다. */
  isSubmitting: boolean;
  onSubmit: (input: PlaceVoteInput) => void;
  onClose: () => void;
};

/** 이 장소로 찬반 투표를 올리는 하단 창. 마감은 7일 뒤 22시로 시작하고 바꿀 수 있습니다. */
export function PlaceVoteSheet({
  placeName,
  detail,
  isSubmitting,
  onSubmit,
  onClose,
}: PlaceVoteSheetProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState(getDefaultVoteDeadline);

  return (
    <FormSheet
      title={placeName}
      subtitle={detail}
      submitTitle="투표 올리기"
      canSubmit={title.trim() !== '' && !isSubmitting}
      onSubmit={() =>
        onSubmit({
          title: title.trim(),
          description: description.trim(),
          endAt: toVoteEndAt(deadline),
        })
      }
      onClose={onClose}
    >
      <View style={styles.field}>
        <Input
          accessibilityLabel="투표 제목"
          value={title}
          maxLength={30}
          placeholder="투표 제목을 입력해 주세요"
          onChangeText={setTitle}
        />
        <Input
          accessibilityLabel="하고 싶은 말"
          value={description}
          maxLength={50}
          placeholder="하고 싶은 말을 적어 주세요 (선택)"
          onChangeText={setDescription}
        />
      </View>
      <VoteDeadlinePicker value={deadline} onChange={setDeadline} />
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.sm },
});
