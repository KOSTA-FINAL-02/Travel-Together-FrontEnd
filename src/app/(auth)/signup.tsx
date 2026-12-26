import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/api/client';
import { ErrorCode } from '@/api/error-code';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Input } from '@/components/input';
import {
  type Agreements,
  NO_AGREEMENTS,
  TermsAgreementList,
} from '@/components/member/terms-agreement-list';
import { PressableScale } from '@/components/pressable-scale';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useCreateMember } from '@/hooks/use-member';
import { useRevealFocusedInput } from '@/hooks/use-reveal-focused-input';

// 백엔드 CreateMemberRequest 의 검증 규칙과 맞춥니다.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_PATTERN = /^[!-~]{8,64}$/;

export default function SignupScreen() {
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [agreements, setAgreements] = useState<Agreements>(NO_AGREEMENTS);
  const signup = useCreateMember();
  const { scrollProps, contentRef, handleFocus } = useRevealFocusedInput();

  const [isSubmitted, setIsSubmitted] = useState(false);
  const nicknameError =
    isSubmitted && nickname.trim() === ''
      ? '닉네임을 입력해 주세요.'
      : undefined;
  const emailError =
    (email || isSubmitted) && !EMAIL_PATTERN.test(email.trim())
      ? '이메일 형식이 올바르지 않아요.'
      : undefined;
  const passwordError =
    (password || isSubmitted) && !PASSWORD_PATTERN.test(password)
      ? '영문, 숫자, 기호로 8~64자를 입력해 주세요.'
      : undefined;
  const confirmError =
    (passwordConfirm || isSubmitted) && passwordConfirm !== password
      ? '비밀번호가 일치하지 않아요.'
      : undefined;
  const isAllAgreed = Object.values(agreements).every(Boolean);
  const isDuplicate =
    signup.error instanceof ApiError &&
    signup.error.code === ErrorCode.DUPLICATE_EMAIL;

  function handleChangeEmail(value: string) {
    setEmail(value);
    signup.reset();
  }

  function handleSubmit() {
    // 버튼이 꺼져 있어도 키보드의 완료 키로 들어올 수 있습니다.
    if (signup.isPending || !isAllAgreed) return;
    setIsSubmitted(true);
    const isValid =
      nickname.trim() !== '' &&
      EMAIL_PATTERN.test(email.trim()) &&
      PASSWORD_PATTERN.test(password) &&
      passwordConfirm === password;
    if (!isValid) return;
    signup.mutate(
      { nickname: nickname.trim(), email: email.trim(), password },
      {
        onSuccess: () =>
          router.dismissTo({ pathname: '/login', params: { signedUp: '1' } }),
      },
    );
  }

  function handleBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/login');
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <PressableScale
          feedback="fade"
          accessibilityRole="button"
          accessibilityLabel="뒤로 가기"
          hitSlop={Spacing.sm}
          onPress={handleBack}
        >
          <ChevronLeft color={Colors.textStrong} size={22} />
        </PressableScale>
        <AppText accessibilityRole="header" style={styles.headerTitle}>
          회원가입
        </AppText>
      </View>

      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <ScrollView
          {...scrollProps}
          contentContainerStyle={styles.scrollContent}
          alwaysBounceVertical={false}
          keyboardShouldPersistTaps="handled"
        >
          <View ref={contentRef} style={styles.body}>
            <View style={styles.content}>
              <Input
                required
                label="닉네임"
                placeholder="닉네임을 입력해 주세요."
                value={nickname}
                onChangeText={setNickname}
                onFocus={handleFocus}
                error={nicknameError}
                maxLength={20}
              />
              <View style={styles.fields}>
                <Input
                  required
                  label="이메일"
                  placeholder="name@example.com"
                  value={email}
                  onChangeText={handleChangeEmail}
                  onFocus={handleFocus}
                  error={isDuplicate ? signup.error?.message : emailError}
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  maxLength={254}
                />
                <Input
                  required
                  label="비밀번호"
                  placeholder="비밀번호를 입력해 주세요."
                  value={password}
                  onChangeText={setPassword}
                  onFocus={handleFocus}
                  error={passwordError}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  secureTextEntry
                />
                <Input
                  required
                  label="비밀번호 확인"
                  placeholder="비밀번호를 다시 입력해 주세요."
                  value={passwordConfirm}
                  onChangeText={setPasswordConfirm}
                  onFocus={handleFocus}
                  onSubmitEditing={handleSubmit}
                  error={confirmError}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  secureTextEntry
                />
              </View>
            </View>

            {/* 화면이 넉넉하면 바닥에 붙고, 낮으면 입력 칸과 함께 스크롤됩니다. */}
            <View style={styles.actions}>
              <TermsAgreementList
                agreements={agreements}
                onChange={setAgreements}
              />
              {signup.error && !isDuplicate ? (
                <AppText accessibilityRole="alert" style={styles.error}>
                  {signup.error.message}
                </AppText>
              ) : null}
              <Button
                size="lg"
                title={signup.isPending ? '가입 중…' : '가입하기'}
                disabled={signup.isPending || !isAllAgreed}
                onPress={handleSubmit}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  header: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  headerTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.textStrong,
  },
  scrollContent: { flexGrow: 1 },
  body: { flexGrow: 1, justifyContent: 'space-between' },
  content: {
    padding: Spacing.md,
    paddingTop: Spacing.xl,
  },
  fields: { marginTop: Spacing.xs, gap: Spacing.md },
  actions: { gap: Spacing.md, padding: Spacing.md },
  error: { fontSize: FontSize.body, color: Colors.errorText },
});
