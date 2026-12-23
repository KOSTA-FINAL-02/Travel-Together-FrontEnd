import { StyleSheet, View } from 'react-native';

import { Checkbox } from '@/components/member/checkbox';
import { TermsAgreement } from '@/components/member/terms-agreement';
import { PRIVACY_TERMS, SERVICE_TERMS } from '@/constants/terms';
import { Colors, Spacing } from '@/constants/theme';

export type Agreements = {
  isOldEnough: boolean;
  isServiceAgreed: boolean;
  isPrivacyAgreed: boolean;
};

export const NO_AGREEMENTS: Agreements = {
  isOldEnough: false,
  isServiceAgreed: false,
  isPrivacyAgreed: false,
};

type TermsAgreementListProps = {
  agreements: Agreements;
  onChange: (agreements: Agreements) => void;
};

/** 가입에 필요한 동의 항목. 이메일 가입과 카카오 로그인이 함께 씁니다. */
export function TermsAgreementList({
  agreements,
  onChange,
}: TermsAgreementListProps) {
  const { isOldEnough, isServiceAgreed, isPrivacyAgreed } = agreements;

  function handleAgreeAll(isAgreed: boolean) {
    onChange({
      isOldEnough: isAgreed,
      isServiceAgreed: isAgreed,
      isPrivacyAgreed: isAgreed,
    });
  }

  return (
    <View style={styles.list}>
      <Checkbox
        label="전체 동의"
        isChecked={isOldEnough && isServiceAgreed && isPrivacyAgreed}
        onChange={handleAgreeAll}
      />
      <View style={styles.divider} />
      <Checkbox
        label="만 14세 이상입니다 (필수)"
        isChecked={isOldEnough}
        onChange={value => onChange({ ...agreements, isOldEnough: value })}
      />
      <TermsAgreement
        label="이용약관 동의 (필수)"
        terms={SERVICE_TERMS}
        isAgreed={isServiceAgreed}
        onChange={value => onChange({ ...agreements, isServiceAgreed: value })}
      />
      <TermsAgreement
        label="개인정보 수집·이용 동의 (필수)"
        terms={PRIVACY_TERMS}
        isAgreed={isPrivacyAgreed}
        onChange={value => onChange({ ...agreements, isPrivacyAgreed: value })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.md },
  divider: { height: 1, backgroundColor: Colors.stroke },
});
