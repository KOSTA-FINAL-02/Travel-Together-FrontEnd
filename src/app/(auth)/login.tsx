import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Image } from 'expo-image';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Input } from '@/components/input';
import { AppleLoginButton } from '@/components/member/apple-login-button';
import { Checkbox } from '@/components/member/checkbox';
import { KakaoLoginButton } from '@/components/member/kakao-login-button';
import { SocialConsentSheet } from '@/components/member/social-consent-sheet';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { useAppleLogin, useKakaoLogin, useLogin } from '@/hooks/use-member';
import { useRevealFocusedInput } from '@/hooks/use-reveal-focused-input';
import { isSecureStorageAvailable } from '@/stores/secure-storage';
import { useLoginPreferenceStore } from '@/stores/login-preference-store';

const HERO_ROUTE = require('@/assets/images/auth/login-route.svg');
/** 뒤로 가기 버튼이 있는 헤더의 높이 */
const HEADER_HEIGHT = 56;

type SocialProvider = 'KAKAO' | 'APPLE';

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
  const [isAutoLogin, setIsAutoLogin] = useState(true);
  const [notice, setNotice] = useState('');
  const login = useLogin();
  const kakaoLogin = useKakaoLogin();
  const appleLogin = useAppleLogin();
  const [isConsentOpen, setIsConsentOpen] = useState(false);
  // 창이 닫히는 동안에도 제목이 남도록, 닫을 때 지우지 않습니다.
  const [provider, setProvider] = useState<SocialProvider>('KAKAO');
  const shouldStartSocialLogin = useRef(false);
  const isPending =
    login.isPending || kakaoLogin.isPending || appleLogin.isPending;
  const loginError = login.error ?? kakaoLogin.error ?? appleLogin.error;
  const insets = useSafeAreaInsets();
  const { scrollProps, contentRef, handleFocus } = useRevealFocusedInput();

  function handleBack() {
    // 주소로 바로 열어 돌아갈 화면이 없으면 홈으로 갑니다.
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  function finishLogin(isSaved: boolean) {
    // 로그인 화면만 닫아 보던 화면(초대·장소 상세 등)으로 돌아갑니다.
    if (router.canGoBack()) router.back();
    else router.replace('/');
    if (!isSaved) {
      Alert.alert(
        '자동 로그인을 저장하지 못했어요',
        '이번에는 로그인되지만, 앱을 다시 열면 다시 로그인해야 해요.',
      );
    }
  }

  function handleSocialPress(nextProvider: SocialProvider) {
    if (isPending) return;
    Keyboard.dismiss();
    setProvider(nextProvider);
    setIsConsentOpen(true);
  }

  function handleConsentAgree() {
    setIsConsentOpen(false);
    // iOS 는 창이 닫히는 중에 카카오·Apple 로그인 화면을 띄우지 못할 수 있어, 닫힌 뒤에 시작합니다.
    if (Platform.OS === 'ios') shouldStartSocialLogin.current = true;
    else startSocialLogin();
  }

  function handleConsentDismiss() {
    if (!shouldStartSocialLogin.current) return;
    shouldStartSocialLogin.current = false;
    startSocialLogin();
  }

  function startSocialLogin() {
    if (isPending) return;
    login.reset();
    kakaoLogin.reset();
    appleLogin.reset();
    setNotice('');
    const socialLogin = provider === 'KAKAO' ? kakaoLogin : appleLogin;
    socialLogin.mutate(undefined, {
      onSuccess: result => {
        // 사용자가 취소하면 로그인 화면에 그대로 있습니다.
        if (result) finishLogin(result.isSaved);
      },
    });
  }

  function handleSubmit() {
    if (isPending) return;
    login.reset();
    kakaoLogin.reset();
    appleLogin.reset();
    if (email.trim() === '' || password === '') {
      setNotice('이메일과 비밀번호를 입력해 주세요.');
      return;
    }
    setNotice('');
    const trimmedEmail = email.trim();
    login.mutate(
      { email: trimmedEmail, password, isAutoLogin },
      {
        onSuccess: ({ isSaved }) => {
          void setSavedEmail(isEmailSaved ? trimmedEmail : null);
          finishLogin(isSaved);
        },
      },
    );
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScrollView
        {...scrollProps}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View ref={contentRef} style={styles.content}>
          <SafeAreaView edges={['top']} style={styles.hero}>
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
                  가입을 마쳤어요. 로그인해 주세요.
                </AppText>
              ) : null}
              <View style={styles.credentials}>
                <View style={styles.fields}>
                  <Input
                    label="이메일"
                    placeholder="name@example.com"
                    value={email}
                    onChangeText={setTypedEmail}
                    onFocus={handleFocus}
                    autoCapitalize="none"
                    autoComplete="email"
                    keyboardType="email-address"
                  />
                  <Input
                    label="비밀번호"
                    placeholder="비밀번호를 입력해 주세요."
                    value={password}
                    onChangeText={setPassword}
                    onFocus={handleFocus}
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

              {notice ? (
                <AppText style={styles.notice}>{notice}</AppText>
              ) : null}
              {loginError ? (
                <AppText accessibilityRole="alert" style={styles.error}>
                  {loginError.message}
                </AppText>
              ) : null}
              <Button
                size="lg"
                title={login.isPending ? '로그인 중…' : '로그인'}
                disabled={isPending}
                onPress={handleSubmit}
              />

              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <AppText style={styles.dividerText}>또는</AppText>
                <View style={styles.dividerLine} />
              </View>

              <View style={styles.socialButtons}>
                <AppleLoginButton
                  isPending={appleLogin.isPending}
                  disabled={isPending}
                  onPress={() => handleSocialPress('APPLE')}
                />
                <KakaoLoginButton
                  isPending={kakaoLogin.isPending}
                  disabled={isPending}
                  onPress={() => handleSocialPress('KAKAO')}
                />
              </View>
            </View>

            <View style={styles.footer}>
              <AppText style={styles.footerText}>처음이신가요?</AppText>
              {/* 로그인 요청 중에 가입 화면이 위에 쌓이면, 완료 뒤 그 화면만 닫힙니다. */}
              <Link
                href="/signup"
                onPress={event => {
                  if (isPending) event.preventDefault();
                }}
              >
                <AppText style={styles.footerLink}>이메일로 가입하기</AppText>
              </Link>
            </View>
          </SafeAreaView>
        </View>
      </ScrollView>

      {/* 헤더 없이 뒤로 가기 버튼만 색 영역 위에 띄웁니다. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="뒤로 가기"
        style={[styles.back, { top: insets.top + Spacing.xs }]}
        onPress={handleBack}
      >
        {/* iOS 26 부터는 하단 네비바와 같은 유리(Liquid Glass) 효과를 씁니다. 그 밖에는 반투명 원입니다. */}
        {isLiquidGlassAvailable() ? (
          // regular 는 밝은 화면에서 거의 흰색으로 보여, 아래 색이 비치는 clear 를 씁니다.
          <GlassView
            isInteractive
            glassEffectStyle="clear"
            // 스크롤해 흰 본문 위에 와도 흰 화살표가 보이게 짙은 색을 살짝 입힙니다.
            tintColor={`${Colors.navy}99`}
            style={styles.backCircle}
          >
            <ChevronLeft size={FontSize.display} color={Colors.surface} />
          </GlassView>
        ) : (
          <View style={[styles.backCircle, styles.backFallback]}>
            <ChevronLeft size={FontSize.display} color={Colors.surface} />
          </View>
        )}
      </Pressable>
      <SocialConsentSheet
        title={provider === 'KAKAO' ? '카카오로 시작하기' : 'Apple로 시작하기'}
        isVisible={isConsentOpen}
        onAgree={handleConsentAgree}
        onClose={() => setIsConsentOpen(false)}
        onDismiss={handleConsentDismiss}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  content: { flexGrow: 1 },
  hero: {
    backgroundColor: Colors.main,
    paddingHorizontal: Spacing.lg,
    // 위쪽은 투명 헤더(뒤로 가기)가 덮는 높이만큼 띄웁니다.
    paddingTop: HEADER_HEIGHT,
    paddingBottom: Spacing.xl + Spacing.sm,
    gap: Spacing.md,
  },
  back: { position: 'absolute', left: Spacing.md },
  backCircle: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
  },
  // 유리 효과를 못 쓰는 기기용: 파란 영역과 흰 본문 모두에서 보이게 짙은 색에 투명도(60%)
  backFallback: { backgroundColor: `${Colors.navy}99` },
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
  socialButtons: { gap: Spacing.sm + Spacing.xs },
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
