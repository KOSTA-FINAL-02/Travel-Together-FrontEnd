import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function ExpensesScreen() {
  return (
    <PlaceholderScreen
      title="지출"
      description="예산, 지출 목록 (담당: 지출)"
      links={[
        {
          label: '지출 등록',
          href: {
            pathname: '/trips/[tripId]/expenses/new',
            params: { tripId: '1' },
          },
        },
        {
          label: '정산하기',
          href: {
            pathname: '/trips/[tripId]/expenses/settle',
            params: { tripId: '1' },
          },
        },
      ]}
    />
  );
}
