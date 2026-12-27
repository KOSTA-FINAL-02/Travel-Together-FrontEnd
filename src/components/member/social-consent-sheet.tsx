import { X } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { BottomSheet } from '@/components/bottom-sheet';
import { Button } from '@/components/button';
import {
  type Agreements,
  NO_AGREEMENTS,
  TermsAgreementList,
} from '@/components/member/terms-agreement-list';
import { PressableScale } from '@/components/pressable-scale';
import { Colors, FontSize, Spacing } from '@/constants/theme';

type SocialConsentSheetProps = {
  /** 예: 카카오로 시작하기 */
  title: string;
  isVisible: boolean;
  onAgree: () => void;
  onClose: () => void;
  /** iOS 에서 창이 다 닫힌 뒤에 불립니다. */
  onDismiss: () => void;
};

/**
 * 카카오·Apple 로그인 전에 동의를 받는 하단 창.
 * 처음 로그인하면 서버가 바로 가입시키므로, 요청을 보내기 전에 받습니다.
 */
export function SocialConsentSheet({
  title,
  isVisible,
  onAgree,
  onClose,
  onDismiss,
}: SocialConsentSheetProps) {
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
    <BottomSheet
      isVisible={isVisible}
      onDismiss={onDismiss}
      onClose={handleClose}
      header={close => (
        <View style={styles.header}>
          <AppText accessibilityRole="header" style={styles.title}>
            {title}
          </AppText>
          <PressableScale
            feedback="fade"
            accessibilityRole="button"
            accessibilityLabel="동의 창 닫기"
            hitSlop={Spacing.sm}
            onPress={close}
          >
            <X color={Colors.textStrong} size={22} />
          </PressableScale>
        </View>
      )}
    >
      {() => (
        <>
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
        </>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
    paddingHorizontal: Spacing.md,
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
