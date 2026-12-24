import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Input } from '@/components/input';
import { KeyboardFill } from '@/components/keyboard-fill';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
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
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.container} behavior="padding">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="닫기"
          style={styles.backdrop}
          onPress={onClose}
        />
        <SafeAreaView style={styles.sheet} edges={['bottom']}>
          <KeyboardFill />
          <View style={styles.content}>
            <AppText accessibilityRole="header" style={styles.title}>
              여행 이름 수정
            </AppText>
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
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'flex-end' },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.text,
    opacity: 0.4,
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
  },
  content: { padding: Spacing.md, gap: Spacing.md },
  title: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
});
