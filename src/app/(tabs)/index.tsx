import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function HomeScreen() {
  return (
    <PlaceholderScreen
      safeTop
      title="홈"
      description="다가오는 여행, 알림, 새 여행 시작 (담당: 홈·모임)"
      links={[
        { label: '새 여행 만들기', href: '/trips/new' },
        {
          label: '여행 상세 (예시)',
          href: { pathname: '/trips/[tripId]/course', params: { tripId: '1' } },
        },
        {
          label: '초대 승인 (예시)',
          href: { pathname: '/invite/[code]', params: { code: 'DEMO' } },
        },
        { label: '로그인', href: '/login' },
      ]}
    />
  );
}
