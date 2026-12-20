import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/api/client';
import { ErrorCode } from '@/api/error-code';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Input } from '@/components/input';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { useJoinTrip } from '@/hooks/use-trip';

/** 초대 코드 길이. 서버가 만드는 코드와 같습니다. */
const INVITE_CODE_LENGTH = 6;

type JoinTripSheetProps = {
  onClose: () => void;
};

/** 서버 코드로 나눈 참여 실패 안내. 코드 입력칸 아래에 보여 줍니다. */
function getJoinErrorMessage(error: Error) {
  if (error instanceof ApiError) {
    if (error.code === ErrorCode.INVALID_INVITATION_CODE) {
      return '초대 코드를 다시 확인해 주세요.';
    }
    if (error.code === ErrorCode.ALREADY_JOINED) {
      return '이미 참여 중인 여행이에요.';
    }
    if (error.code === ErrorCode.CANNOT_REJOIN) {
      return '나갔거나 내보내진 여행에는 다시 참여할 수 없어요.';
    }
  }
  return error.message;
}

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
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.container} behavior="padding">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="닫기"
          style={styles.backdrop}
          onPress={onClose}
        />
        <SafeAreaView style={styles.sheet} edges={['bottom']}>
          <View style={styles.content}>
            <View style={styles.heading}>
              <AppText accessibilityRole="header" style={styles.title}>
                초대 코드로 참여하기
              </AppText>
              <AppText style={styles.description}>
                방장에게 받은 {INVITE_CODE_LENGTH}자리 코드를 입력해 주세요.
              </AppText>
            </View>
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
  heading: { gap: Spacing.xs },
  title: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
  description: { fontSize: FontSize.body, color: Colors.textSecondary },
  codeInput: {
    textAlign: 'center',
    fontSize: FontSize.xl,
    fontWeight: '700',
    letterSpacing: 6,
  },
});
