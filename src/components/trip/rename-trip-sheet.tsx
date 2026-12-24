import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { BottomSheet } from '@/components/bottom-sheet';
import { Button } from '@/components/button';
import { Input } from '@/components/input';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useUpdateTrip } from '@/hooks/use-trip';

type RenameTripSheetProps = {
  tripId: string;
  initialName: string;
  onClose: () => void;
};

/** 여행 이름을 고치는 하단 창. 열 때만 렌더링합니다. */
export function RenameTripSheet({
  tripId,
  initialName,
  onClose,
}: RenameTripSheetProps) {
  const [tripName, setTripName] = useState(initialName);
  const { mutate, isPending, error } = useUpdateTrip(tripId);
  const trimmedName = tripName.trim();
  const canSave = trimmedName !== '' && !isPending;

  const handleSubmit = () => {
    if (!canSave) return;
    mutate({ trip_name: trimmedName }, { onSuccess: onClose });
  };

  return (
    <BottomSheet
      onClose={onClose}
      header={() => (
        <View style={styles.heading}>
          <AppText accessibilityRole="header" style={styles.title}>
            여행 이름 수정
          </AppText>
        </View>
      )}
    >
      {() => (
        <View style={styles.content}>
          <Input
            autoFocus
            value={tripName}
            maxLength={20}
            returnKeyType="done"
            onChangeText={setTripName}
            onSubmitEditing={handleSubmit}
            error={error?.message}
          />
          <Button
            title={isPending ? '저장하는 중...' : '저장하기'}
            disabled={!canSave}
            onPress={handleSubmit}
          />
        </View>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, gap: Spacing.md },
  heading: {
    paddingTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  title: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
});
