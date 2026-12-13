import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function TripDetailScreen() {
  return (
    <PlaceholderScreen
      title="상세"
      description="멤버, 초대, 예산, 알림 (담당: 소통)"
      links={[
        {
          label: '날짜 선택',
          href: { pathname: '/trips/[tripId]/dates', params: { tripId: '1' } },
        },
        {
          label: '투표',
          href: { pathname: '/trips/[tripId]/votes', params: { tripId: '1' } },
        },
      ]}
    />
  );
}
