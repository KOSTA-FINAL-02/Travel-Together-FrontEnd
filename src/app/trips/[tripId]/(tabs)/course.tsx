import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function CourseScreen() {
  return (
    <PlaceholderScreen
      title="코스"
      description="일차별 코스, 지도, 이동 시간 (담당: 코스·지도)"
      links={[
        {
          label: '일정 수정',
          href: {
            pathname: '/trips/[tripId]/course/edit',
            params: { tripId: '1' },
          },
        },
        {
          label: '일정 추가',
          href: {
            pathname: '/trips/[tripId]/course/add',
            params: { tripId: '1' },
          },
        },
        {
          label: '장소 상세 (예시)',
          href: { pathname: '/places/[placeId]', params: { placeId: '1' } },
        },
      ]}
    />
  );
}
