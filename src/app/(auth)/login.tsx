import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function LoginScreen() {
  return (
    <PlaceholderScreen
      safeTop
      title="로그인"
      description="카카오·이메일 로그인 (담당: 인증·마이)"
      links={[
        { label: '이메일로 가입하기', href: '/signup' },
        { label: '홈으로', href: '/' },
      ]}
    />
  );
}
