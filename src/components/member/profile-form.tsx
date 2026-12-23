import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Input } from '@/components/input';
import { BankSelect } from '@/components/member/bank-select';
import { TermsAgreement } from '@/components/member/terms-agreement';
import { ACCOUNT_TERMS } from '@/constants/terms';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useUpdateMember } from '@/hooks/use-member';
import type { GetMemberResponse } from '@/types/member';

type ProfileFormProps = {
  /** 입력칸을 처음 채울 값. 그 뒤에 바뀌어도 입력 중인 값을 덮지 않습니다. */
  member: GetMemberResponse;
};

export function ProfileForm({ member }: ProfileFormProps) {
  const [nickname, setNickname] = useState(member.nickname);
  const [memberName, setMemberName] = useState(member.member_name ?? '');
  const [bankCode, setBankCode] = useState(member.bank_code);
  const [accountNum, setAccountNum] = useState(member.account_num ?? '');
  const [isAccountAgreed, setIsAccountAgreed] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const update = useUpdateMember();

  const hasName = memberName.trim() !== '';
  const hasBank = bankCode !== null;
  const hasNumber = accountNum !== '';
  const hasAccount = hasName || hasBank || hasNumber;
  // 서버는 계좌 정보를 비우는 요청을 무시하므로, 지운 것처럼 보이지 않게 막습니다.
  const isAccountCleared = member.account_num !== null && !hasAccount;
  const needsAccount = hasAccount || isAccountCleared;
  // 계좌를 처음 등록할 때는 보내기 전에 따로 동의를 받습니다.
  const needsConsent = member.account_num === null && hasAccount;

  const nicknameError =
    isSubmitted && nickname.trim() === ''
      ? '닉네임을 입력해주세요.'
      : undefined;
  const nameError =
    isSubmitted && needsAccount && !hasName
      ? '계좌를 저장하려면 이름을 입력해주세요.'
      : undefined;
  const accountError =
    isSubmitted && needsAccount && (!hasBank || !hasNumber)
      ? '은행과 계좌번호를 모두 입력해주세요.'
      : undefined;
  const consentError =
    isSubmitted && needsConsent && !isAccountAgreed
      ? '동의해야 계좌를 저장할 수 있어요.'
      : undefined;

  function handleClearAccount() {
    setMemberName('');
    setBankCode(null);
    setAccountNum('');
    setIsAccountAgreed(false);
  }

  function handleSubmit() {
    if (update.isPending) return;
    setIsSubmitted(true);
    if (nickname.trim() === '') return;
    if (needsAccount && !(hasName && hasBank && hasNumber)) return;
    if (needsConsent && !isAccountAgreed) return;
    update.mutate(
      {
        nickname: nickname.trim(),
        ...(hasAccount && {
          member_name: memberName.trim(),
          bank_code: bankCode ?? undefined,
          account_num: accountNum,
        }),
      },
      {
        onSuccess: () => router.back(),
      },
    );
  }

  return (
    <View style={styles.form}>
      <View style={styles.fields}>
        <Input
          label="닉네임"
          placeholder="닉네임을 입력해주세요."
          value={nickname}
          onChangeText={setNickname}
          error={nicknameError}
          maxLength={20}
        />
        <Input
          label="이메일"
          value={member.email ?? ''}
          placeholder="등록된 이메일이 없어요."
          editable={false}
          style={styles.readOnly}
        />
        <Input
          label="이름"
          placeholder="예금주 이름을 입력해주세요."
          value={memberName}
          onChangeText={setMemberName}
          error={nameError}
          maxLength={20}
        />
        <View style={styles.account}>
          <AppText style={styles.label}>계좌번호</AppText>
          <BankSelect bankCode={bankCode} onSelect={setBankCode}>
            <Input
              accessibilityLabel="계좌번호"
              placeholder="숫자만 입력해주세요."
              value={accountNum}
              onChangeText={value => setAccountNum(value.replace(/\D/g, ''))}
              keyboardType="number-pad"
              maxLength={30}
            />
          </BankSelect>
          {accountError ? (
            <AppText style={styles.error}>{accountError}</AppText>
          ) : null}
        </View>
        {needsConsent ? (
          <View style={styles.account}>
            <TermsAgreement
              label="정산 계좌 수집·이용 동의 (선택)"
              terms={ACCOUNT_TERMS}
              isAgreed={isAccountAgreed}
              onChange={setIsAccountAgreed}
            />
            {consentError ? (
              <AppText accessibilityRole="alert" style={styles.error}>
                {consentError}
              </AppText>
            ) : null}
            {/* 고른 은행은 해제할 수 없어, 동의하지 않을 때 입력을 비울 방법을 둡니다. */}
            <Pressable accessibilityRole="button" onPress={handleClearAccount}>
              <AppText style={styles.clear}>
                동의하지 않고 계좌 입력 지우기
              </AppText>
            </Pressable>
          </View>
        ) : null}
        {/* 카카오 회원(이메일 없음)은 비밀번호가 없습니다. */}
        {member.email !== null ? (
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push('/profile/password')}
          >
            <View style={styles.passwordLink}>
              <AppText style={styles.passwordText}>비밀번호 변경하기</AppText>
              <ChevronRight color={Colors.textSecondary} size={18} />
            </View>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.actions}>
        {update.error ? (
          <AppText accessibilityRole="alert" style={styles.error}>
            {update.error.message}
          </AppText>
        ) : null}
        <Button
          size="lg"
          title={update.isPending ? '저장 중…' : '저장'}
          disabled={update.isPending}
          onPress={handleSubmit}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { flexGrow: 1, justifyContent: 'space-between', gap: Spacing.lg },
  fields: { gap: Spacing.md },
  readOnly: {
    backgroundColor: Colors.borderLight,
    color: Colors.textSecondary,
  },
  account: { gap: Spacing.sm },
  label: { fontSize: FontSize.sm, color: Colors.textLabel },
  clear: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textDecorationLine: 'underline',
  },
  passwordLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
  },
  passwordText: { fontSize: FontSize.md, color: Colors.text },
  actions: { gap: Spacing.sm },
  error: { fontSize: FontSize.body, color: Colors.errorText },
});
