import { Image } from 'expo-image';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { MessageCircle } from 'lucide-react-native';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Input } from '@/components/input';
import { Checkbox } from '@/components/member/checkbox';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useLogin } from '@/hooks/use-member';
import { isSecureStorageAvailable } from '@/stores/secure-storage';
import { useLoginPreferenceStore } from '@/stores/login-preference-store';

const HERO_ROUTE = require('@/assets/images/auth/login-route.svg');

export default function LoginScreen() {
  const { signedUp } = useLocalSearchParams<{ signedUp?: string }>();
  const savedEmail = useLoginPreferenceStore(state => state.savedEmail);
  const setSavedEmail = useLoginPreferenceStore(state => state.setSavedEmail);
  // 저장된 이메일은 앱을 켠 뒤 늦게 읽힐 수 있어, 사용자가 건드리기 전까지만 따라갑니다.
  const [typedEmail, setTypedEmail] = useState<string | null>(null);
  const [emailSavedChoice, setEmailSavedChoice] = useState<boolean | null>(
    null,
  );
  const email = typedEmail ?? savedEmail ?? '';
  const isEmailSaved = emailSavedChoice ?? savedEmail !== null;
  const [password, setPassword] = useState('');
  const [isAutoLogin, setIsAutoLogin] = useState(false);
  const [notice, setNotice] = useState('');
  const login = useLogin();

  function handleSubmit() {
    if (login.isPending) return;
    login.reset();
    if (email.trim() === '' || password === '') {
      setNotice('이메일과 비밀번호를 입력해주세요.');
      return;
    }
    setNotice('');
    const trimmedEmail = email.trim();
    login.mutate(
      { email: trimmedEmail, password, isAutoLogin },
      {
        onSuccess: ({ isSaved }) => {
          void setSavedEmail(isEmailSaved ? trimmedEmail : null);
          // 로그인 화면을 닫고 홈으로 돌아갑니다. (replace 는 홈이 두 번 쌓입니다)
          router.dismissTo('/');
          if (!isSaved) {
            Alert.alert(
              '자동 로그인을 저장하지 못했어요',
              '이번에는 로그인되지만, 앱을 다시 열면 다시 로그인해야 해요.',
            );
          }
        },
      },
    );
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <SafeAreaView edges={{ top: 'maximum' }} style={styles.hero}>
          <Image source={HERO_ROUTE} contentFit="fill" style={styles.route} />
          <View style={styles.titles}>
            <AppText style={styles.appName}>Travel Together</AppText>
            <AppText style={styles.slogan}>
              {'친구들과 같이 짜고,\n같이 떠나고, 깔끔하게 정산해요'}
            </AppText>
          </View>
        </SafeAreaView>

        <SafeAreaView edges={{ bottom: 'maximum' }} style={styles.body}>
          <View style={styles.form}>
            {signedUp ? (
              <AppText style={styles.notice}>
                회원가입이 완료되었습니다. 로그인해 주세요.
              </AppText>
            ) : null}
            <Button
              size="lg"
              variant="kakao"
              title="카카오로 시작하기"
              icon={
                <MessageCircle
                  color={Colors.kakaoText}
                  fill={Colors.kakaoText}
                  size={20}
                />
              }
              onPress={() => setNotice('카카오 로그인은 준비 중입니다.')}
            />

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <AppText style={styles.dividerText}>이메일로 로그인</AppText>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.credentials}>
              <View style={styles.fields}>
                <Input
                  label="이메일"
                  placeholder="name@example.com"
                  value={email}
                  onChangeText={setTypedEmail}
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                />
                <Input
                  label="비밀번호"
                  placeholder="비밀번호를 입력해주세요."
                  value={password}
                  onChangeText={setPassword}
                  onSubmitEditing={handleSubmit}
                  autoCapitalize="none"
                  autoComplete="current-password"
                  secureTextEntry
                />
              </View>
              {/* 웹에는 안전한 저장소가 없어 자동 로그인·이메일 저장을 지원하지 않습니다. */}
              {isSecureStorageAvailable ? (
                <View style={styles.options}>
                  <Checkbox
                    label="자동 로그인"
                    isChecked={isAutoLogin}
                    onChange={setIsAutoLogin}
                  />
                  <Checkbox
                    label="이메일 기억하기"
                    isChecked={isEmailSaved}
                    onChange={setEmailSavedChoice}
                  />
                </View>
              ) : null}
            </View>

            {notice ? <AppText style={styles.notice}>{notice}</AppText> : null}
            {login.error ? (
              <AppText accessibilityRole="alert" style={styles.error}>
                {login.error.message}
              </AppText>
            ) : null}
            <Button
              size="lg"
              title={login.isPending ? '로그인 중…' : '로그인'}
              disabled={login.isPending}
              onPress={handleSubmit}
            />
          </View>

          <View style={styles.footer}>
            <AppText style={styles.footerText}>처음이신가요?</AppText>
            <Link href="/signup">
              <AppText style={styles.footerLink}>이메일로 가입하기</AppText>
            </Link>
          </View>
        </SafeAreaView>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  content: { flexGrow: 1 },
  hero: {
    backgroundColor: Colors.main,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xl + Spacing.sm,
    gap: Spacing.md,
  },
  route: { width: '100%', aspectRatio: 342 / 54 },
  titles: { gap: Spacing.md },
  appName: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.heroSubtitle,
  },
  slogan: {
    fontSize: FontSize.display,
    lineHeight: 36.4,
    letterSpacing: -0.4,
    fontWeight: '700',
    color: Colors.surface,
  },
  body: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingTop: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xl - 2,
    gap: Spacing.md,
  },
  form: { gap: Spacing.lg },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.sm,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.borderLight },
  dividerText: { fontSize: FontSize.sm, color: Colors.textSub },
  credentials: { gap: Spacing.sm },
  fields: { gap: Spacing.md },
  options: { flexDirection: 'row', justifyContent: 'space-between' },
  notice: { fontSize: FontSize.sm, color: Colors.brand, textAlign: 'center' },
  error: { fontSize: FontSize.body, color: Colors.errorText },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  footerText: { fontSize: FontSize.body, color: Colors.textSub },
  footerLink: {
    fontSize: FontSize.body,
    fontWeight: '700',
    color: Colors.brand,
  },
});
