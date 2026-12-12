import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function TripsScreen() {
  return (
    <PlaceholderScreen
      safeTop
      title="여행"
      description="다가오는 여행과 종료된 여행 목록 (담당: 홈·모임)"
      links={[
        {
          label: '코스 보기 (예시)',
          href: { pathname: '/trips/[tripId]/course', params: { tripId: '1' } },
        },
      ]}
    />
  );
}
