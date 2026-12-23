import { useState } from 'react';
import { Keyboard, StyleSheet } from 'react-native';

import { AppText } from '@/components/app-text';
import { TermsSheet } from '@/components/member/terms-sheet';
import { PRIVACY_TERMS, SERVICE_TERMS, type Terms } from '@/constants/terms';
import { Colors, FontSize } from '@/constants/theme';

/** 카카오 로그인 버튼 아래의 약관 안내. 약관 이름을 누르면 전문이 열립니다. */
export function KakaoTermsNotice() {
  const [openTerms, setOpenTerms] = useState<Terms | null>(null);

  function handleOpen(terms: Terms) {
    Keyboard.dismiss();
    setOpenTerms(terms);
  }

  function handleClose() {
    setOpenTerms(null);
  }

  return (
    <>
      <AppText style={styles.notice}>
        카카오로 로그인하면 만 14세 이상이며{'\n'}
        <AppText
          accessibilityRole="link"
          style={styles.link}
          onPress={() => handleOpen(SERVICE_TERMS)}
        >
          이용약관
        </AppText>
        과{' '}
        <AppText
          accessibilityRole="link"
          style={styles.link}
          onPress={() => handleOpen(PRIVACY_TERMS)}
        >
          개인정보 수집·이용
        </AppText>
        에 동의하는 것으로 봅니다.
      </AppText>
      {openTerms && (
        <TermsSheet
          terms={openTerms}
          onAgree={handleClose}
          onClose={handleClose}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  notice: {
    fontSize: FontSize.sm,
    lineHeight: FontSize.sm * 1.5,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  link: { textDecorationLine: 'underline' },
});
