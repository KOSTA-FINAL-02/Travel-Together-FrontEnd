import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MOCK_TRIP_DAYS } from '@/api/place.mock';
import { AppText } from '@/components/app-text';
import { Input } from '@/components/input';
import { OptionChip } from '@/components/option-chip';
import { FormSheet } from '@/components/form-sheet';
import { Colors, FontSize, Spacing } from '@/constants/theme';

type PlaceVoteSheetProps = {
  placeName: string;
  detail: string | null;
  onSubmit: () => void;
  onClose: () => void;
};

/** 이 장소로 투표를 올리는 하단 창 */
export function PlaceVoteSheet({
  placeName,
  detail,
  onSubmit,
  onClose,
}: PlaceVoteSheetProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  return (
    <FormSheet
      title={placeName}
      subtitle={detail}
      submitTitle="투표 올리기"
      canSubmit={title.trim() !== ''}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <View style={styles.field}>
        <Input
          accessibilityLabel="투표 제목"
          value={title}
          maxLength={30}
          placeholder="투표 제목을 입력해주세요"
          onChangeText={setTitle}
        />
        <Input
          accessibilityLabel="하고 싶은 말"
          value={description}
          maxLength={50}
          placeholder="하고 싶은 말을 적어주세요 (선택)"
          onChangeText={setDescription}
        />
      </View>
      <View style={styles.field}>
        <AppText style={styles.label}>날짜를 선택해주세요 (선택)</AppText>
        <View style={styles.chips}>
          {MOCK_TRIP_DAYS.map(day => (
            <OptionChip
              key={day}
              label={`${day}일차`}
              isSelected={selectedDay === day}
              onPress={() => setSelectedDay(selectedDay === day ? null : day)}
            />
          ))}
        </View>
      </View>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.sm },
  label: { fontSize: FontSize.xs, color: Colors.black },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
});
