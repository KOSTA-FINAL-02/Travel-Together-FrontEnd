import { useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Checkbox } from '@/components/member/checkbox';
import { TermsSheet } from '@/components/member/terms-sheet';
import { PressableScale } from '@/components/pressable-scale';
import type { Terms } from '@/constants/terms';
import { Colors, FontSize, Spacing } from '@/constants/theme';

type TermsAgreementProps = {
  label: string;
  terms: Terms;
  isAgreed: boolean;
  onChange: (isAgreed: boolean) => void;
};

/** 동의 체크박스와 약관 전문을 여는 보기 버튼 */
export function TermsAgreement({
  label,
  terms,
  isAgreed,
  onChange,
}: TermsAgreementProps) {
  const [isOpen, setIsOpen] = useState(false);

  function handleOpen() {
    Keyboard.dismiss();
    setIsOpen(true);
  }

  function handleAgree() {
    onChange(true);
    setIsOpen(false);
  }

  return (
    <View style={styles.container}>
      <Checkbox label={label} isChecked={isAgreed} onChange={onChange} />
      <PressableScale
        feedback="fade"
        accessibilityRole="button"
        accessibilityLabel={`${terms.title} 보기`}
        hitSlop={Spacing.sm}
        onPress={handleOpen}
      >
        <AppText style={styles.view}>보기</AppText>
      </PressableScale>
      {isOpen && (
        <TermsSheet
          terms={terms}
          onAgree={handleAgree}
          onClose={() => setIsOpen(false)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    // 글자를 크게 키운 기기에서는 보기 버튼이 다음 줄로 내려갑니다.
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  view: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textDecorationLine: 'underline',
  },
});
