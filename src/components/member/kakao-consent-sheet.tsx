import { X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import {
  type Agreements,
  NO_AGREEMENTS,
  TermsAgreementList,
} from '@/components/member/terms-agreement-list';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type KakaoConsentSheetProps = {
  isVisible: boolean;
  onAgree: () => void;
  onClose: () => void;
  /** iOS 에서 창이 다 닫힌 뒤에 불립니다. */
  onDismiss: () => void;
};

/**
 * 카카오 로그인 전에 동의를 받는 하단 창.
 * 처음 로그인하면 서버가 바로 가입시키므로, 요청을 보내기 전에 받습니다.
 */
export function KakaoConsentSheet({
  isVisible,
  onAgree,
  onClose,
  onDismiss,
}: KakaoConsentSheetProps) {
  const [agreements, setAgreements] = useState<Agreements>(NO_AGREEMENTS);
  const isAllAgreed = Object.values(agreements).every(Boolean);

  // 다른 계정으로 로그인할 수 있어, 동의는 창을 닫을 때마다 지웁니다.
  function handleClose() {
    setAgreements(NO_AGREEMENTS);
    onClose();
  }

  function handleAgree() {
    setAgreements(NO_AGREEMENTS);
    onAgree();
  }

  return (
    <Modal
      transparent
      visible={isVisible}
      animationType="fade"
      onRequestClose={handleClose}
      onDismiss={onDismiss}
    >
      <View style={styles.container}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="닫기"
          style={styles.backdrop}
          onPress={handleClose}
        />
        <SafeAreaView style={styles.sheet} edges={['bottom']}>
          <View style={styles.header}>
            <AppText accessibilityRole="header" style={styles.title}>
              카카오로 시작하기
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="동의 창 닫기"
              hitSlop={Spacing.sm}
              onPress={handleClose}
            >
              <X color={Colors.textStrong} size={22} />
            </Pressable>
          </View>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}
          >
            <TermsAgreementList
              agreements={agreements}
              onChange={setAgreements}
            />
          </ScrollView>
          <View style={styles.footer}>
            <Button
              size="lg"
              title="동의하고 계속하기"
              disabled={!isAllAgreed}
              onPress={handleAgree}
            />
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
    backgroundColor: Colors.black,
    opacity: 0.3,
  },
  sheet: {
    maxHeight: '85%',
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  title: {
    flexShrink: 1,
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.textStrong,
  },
  scroll: { flexShrink: 1 },
  content: { paddingHorizontal: Spacing.md, paddingBottom: Spacing.sm },
  footer: { padding: Spacing.md },
});
