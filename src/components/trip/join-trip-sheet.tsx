import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { BottomSheet } from '@/components/bottom-sheet';
import { Button } from '@/components/button';
import { Input } from '@/components/input';
import { getJoinErrorMessage } from '@/components/trip/join-error-message';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useJoinTrip } from '@/hooks/use-trip';

/** 초대 코드 길이. 서버가 만드는 코드와 같습니다. */
const INVITE_CODE_LENGTH = 6;

type JoinTripSheetProps = {
  onClose: () => void;
};

/** 초대 코드를 입력해 여행에 참여하는 하단 창. 열 때만 렌더링합니다. */
export function JoinTripSheet({ onClose }: JoinTripSheetProps) {
  const [code, setCode] = useState('');
  const { mutate, isPending, error, reset } = useJoinTrip();
  const canSubmit = code.length === INVITE_CODE_LENGTH && !isPending;

  const handleChangeCode = (value: string) => {
    // 코드는 영문 대문자와 숫자뿐이므로, 소문자는 바꾸고 그 밖의 글자는 지웁니다.
    setCode(
      value
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, INVITE_CODE_LENGTH),
    );
    // 고쳐 쓰기 시작하면 이전 실패 안내는 지웁니다.
    if (error) reset();
  };

  const handleSubmit = () => {
    if (!canSubmit) return;
    mutate(
      { invitation_code: code },
      {
        onSuccess: tripId => {
          onClose();
          router.push({
            pathname: '/trips/[tripId]/course',
            params: { tripId: String(tripId) },
          });
        },
      },
    );
  };

  return (
    <BottomSheet
      onClose={onClose}
      header={() => (
        <View style={styles.heading}>
          <AppText accessibilityRole="header" style={styles.title}>
            초대 코드로 참여하기
          </AppText>
          <AppText style={styles.description}>
            방장에게 받은 {INVITE_CODE_LENGTH}자리 코드를 입력해 주세요.
          </AppText>
        </View>
      )}
    >
      {() => (
        <View style={styles.content}>
          <Input
            autoFocus
            value={code}
            placeholder="ABC123"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={INVITE_CODE_LENGTH}
            returnKeyType="done"
            style={styles.codeInput}
            onChangeText={handleChangeCode}
            onSubmitEditing={handleSubmit}
            error={error ? getJoinErrorMessage(error) : undefined}
          />
          <Button
            title={isPending ? '참여하는 중...' : '참여하기'}
            disabled={!canSubmit}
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
    gap: Spacing.xs,
    paddingTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  title: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
  description: { fontSize: FontSize.body, color: Colors.textSecondary },
  codeInput: {
    textAlign: 'center',
    fontSize: FontSize.xl,
    fontWeight: '700',
  },
});
