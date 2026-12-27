import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Input } from '@/components/input';
import { BankSelect } from '@/components/member/bank-select';
import { TermsAgreement } from '@/components/member/terms-agreement';
import { PressableScale } from '@/components/pressable-scale';
import { ACCOUNT_TERMS } from '@/constants/terms';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { BANKS } from '@/constants/bank';
import {
  useDeleteMember,
  useDeleteMemberAccount,
  useUpdateMember,
} from '@/hooks/use-member';
import type { GetMemberResponse } from '@/types/member';

type ProfileFormProps = {
  /** 입력칸을 처음 채울 값. 그 뒤에 바뀌어도 입력 중인 값을 덮지 않습니다. */
  member: GetMemberResponse;
  /** 직접 진입으로 이전 스택이 없을 때 저장 후 돌아갈 여행의 지출 페이지 id */
  returnTripId?: string;
};

export function ProfileForm({ member, returnTripId }: ProfileFormProps) {
  const [nickname, setNickname] = useState(member.nickname);
  const [memberName, setMemberName] = useState(member.member_name ?? '');
  // 지원 목록에서 빠진 은행으로 저장한 계좌는 비워 두어 다시 고르게 합니다.
  const [bankCode, setBankCode] = useState(
    BANKS.some(bank => bank.code === member.bank_code)
      ? member.bank_code
      : null,
  );
  const [accountNum, setAccountNum] = useState(member.account_num ?? '');
  const [isAccountAgreed, setIsAccountAgreed] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const update = useUpdateMember();
  const deleteAccount = useDeleteMemberAccount();
  const withdraw = useDeleteMember();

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
      ? '닉네임을 입력해 주세요.'
      : undefined;
  const nameError =
    isSubmitted && needsAccount && !hasName
      ? '계좌를 저장하려면 이름을 입력해 주세요.'
      : undefined;
  const accountError =
    isSubmitted && needsAccount && (!hasBank || !hasNumber)
      ? '은행과 계좌번호를 모두 입력해 주세요.'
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

  function handleDeleteAccount() {
    deleteAccount.mutate(undefined, {
      onSuccess: () => {
        handleClearAccount();
        setIsSubmitted(false);
      },
    });
  }

  function confirmDeleteAccount() {
    Alert.alert(
      '계좌를 삭제할까요?',
      '정산 상대가 내 계좌를 볼 수 없게 돼요.',
      [
        { text: '취소', style: 'cancel' },
        { text: '삭제', style: 'destructive', onPress: handleDeleteAccount },
      ],
    );
  }

  async function handleWithdraw() {
    try {
      // 로그아웃되면 이 화면이 사라지므로, mutate 의 onSuccess 대신 기다립니다.
      await withdraw.mutateAsync();
    } catch {
      return; // 오류는 withdraw.error 로 보여줍니다.
    }
    router.navigate('/');
    Alert.alert('탈퇴했어요');
  }

  function confirmWithdraw() {
    Alert.alert(
      '정말 탈퇴할까요?',
      '방장인 여행은 다른 멤버에게 넘어가고, 혼자인 여행은 삭제돼요. 계좌를 포함한 개인정보가 삭제되며 되돌릴 수 없어요.',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '탈퇴',
          style: 'destructive',
          onPress: () => void handleWithdraw(),
        },
      ],
    );
  }

  function handleSubmit() {
    // 삭제 중에 저장하면 지운 계좌가 다시 등록될 수 있습니다.
    if (update.isPending || deleteAccount.isPending) return;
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
        onSuccess: () => {
          if (router.canGoBack()) {
            router.back();
            return;
          }
          if (returnTripId) {
            router.replace({
              pathname: '/trips/[tripId]/expenses',
              params: { tripId: returnTripId },
            });
          }
        },
      },
    );
  }

  return (
    <View style={styles.form}>
      <View style={styles.fields}>
        <Input
          label="닉네임"
          placeholder="닉네임을 입력해 주세요."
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
          placeholder="예금주 이름을 입력해 주세요."
          value={memberName}
          onChangeText={setMemberName}
          // 삭제에 성공하면 계좌 칸을 비우므로, 그동안은 입력을 받지 않습니다.
          editable={!deleteAccount.isPending}
          error={nameError}
          maxLength={20}
        />
        <View style={styles.account}>
          <AppText style={styles.label}>계좌번호</AppText>
          <BankSelect
            bankCode={bankCode}
            onSelect={setBankCode}
            disabled={deleteAccount.isPending}
          >
            <Input
              accessibilityLabel="계좌번호"
              placeholder="숫자만 입력해 주세요."
              value={accountNum}
              onChangeText={value => setAccountNum(value.replace(/\D/g, ''))}
              editable={!deleteAccount.isPending}
              keyboardType="number-pad"
              maxLength={30}
            />
          </BankSelect>
          {accountError ? (
            <AppText style={styles.error}>{accountError}</AppText>
          ) : null}
          {member.account_num !== null ? (
            <PressableScale
              feedback="fade"
              accessibilityRole="button"
              disabled={update.isPending || deleteAccount.isPending}
              onPress={confirmDeleteAccount}
              containerStyle={styles.deleteAccount}
            >
              <AppText style={styles.clear}>
                {deleteAccount.isPending ? '삭제 중…' : '계좌 삭제'}
              </AppText>
            </PressableScale>
          ) : null}
          {deleteAccount.error ? (
            <AppText accessibilityRole="alert" style={styles.error}>
              {deleteAccount.error.message}
            </AppText>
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
            <PressableScale
              feedback="fade"
              accessibilityRole="button"
              onPress={handleClearAccount}
            >
              <AppText style={styles.clear}>
                동의하지 않고 계좌 입력 지우기
              </AppText>
            </PressableScale>
          </View>
        ) : null}
        {/* 카카오·Apple 회원(이메일 없음)은 비밀번호가 없습니다. */}
        {member.email !== null ? (
          <PressableScale
            feedback="fade"
            accessibilityRole="link"
            onPress={() => router.push('/profile/password')}
          >
            <View style={styles.passwordLink}>
              <AppText style={styles.passwordText}>비밀번호 변경하기</AppText>
              <ChevronRight color={Colors.textSecondary} size={18} />
            </View>
          </PressableScale>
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
          disabled={update.isPending || deleteAccount.isPending}
          onPress={handleSubmit}
        />
        {withdraw.error ? (
          <AppText accessibilityRole="alert" style={styles.error}>
            {withdraw.error.message}
          </AppText>
        ) : null}
        <PressableScale
          feedback="fade"
          accessibilityRole="button"
          disabled={update.isPending || withdraw.isPending}
          onPress={confirmWithdraw}
          containerStyle={styles.withdraw}
        >
          <AppText style={styles.clear}>
            {withdraw.isPending ? '탈퇴 중…' : '회원 탈퇴'}
          </AppText>
        </PressableScale>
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
  deleteAccount: { alignSelf: 'flex-end' },
  withdraw: {
    alignSelf: 'center',
    justifyContent: 'center',
    minHeight: 44,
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
