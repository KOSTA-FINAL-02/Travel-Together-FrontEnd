import * as Clipboard from 'expo-clipboard';
import { MessageCircle } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, Share, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type InviteTripSheetProps = {
  tripName: string;
  inviteCode: string;
  onClose: () => void;
};

/** 친구를 초대하는 하단 창. 초대 코드를 보여주고 공유·복사할 수 있습니다. 열 때만 렌더링합니다. */
export function InviteTripSheet({
  tripName,
  inviteCode,
  onClose,
}: InviteTripSheetProps) {
  const [isCopied, setIsCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleCopy = async () => {
    // 웹에서는 실패해도 예외 없이 false 를 돌려줄 수 있습니다.
    let isSuccess = false;
    try {
      isSuccess = await Clipboard.setStringAsync(inviteCode);
    } catch {
      isSuccess = false;
    }
    setIsCopied(isSuccess);
    setErrorMessage(isSuccess ? '' : '코드를 복사하지 못했어요.');
  };

  // TODO: 카카오 연동 방식이 정해지면 카카오톡 공유로 바꿉니다.
  const handleShare = async () => {
    try {
      await Share.share({
        message: `'${tripName}'에 초대해요. 초대 코드: ${inviteCode}`,
      });
      setErrorMessage('');
    } catch {
      setErrorMessage('공유 창을 열지 못했어요. 코드를 복사해 주세요.');
    }
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.container}>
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
                친구 초대하기
              </AppText>
              <AppText style={styles.description}>
                {`초대 코드를 받은 친구는 코드를 입력해 '${tripName}'에 참여해요.`}
              </AppText>
            </View>

            <View style={styles.codeBox}>
              <AppText selectable style={styles.code}>
                {inviteCode}
              </AppText>
            </View>

            <View style={styles.actions}>
              <Button
                title="카카오톡으로 친구 초대하기"
                variant="kakao"
                icon={
                  <MessageCircle
                    size={20}
                    color={Colors.text}
                    fill={Colors.text}
                  />
                }
                onPress={handleShare}
              />
              <Button
                title={isCopied ? '복사했어요' : '코드 복사하기'}
                onPress={handleCopy}
              />
              {errorMessage ? (
                <AppText style={styles.error}>{errorMessage}</AppText>
              ) : null}
            </View>
          </View>
        </SafeAreaView>
      </View>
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
  codeBox: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.highlight,
  },
  code: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    letterSpacing: 2,
    color: Colors.text,
  },
  actions: { gap: Spacing.sm },
  error: { fontSize: FontSize.sm, color: Colors.danger },
});
