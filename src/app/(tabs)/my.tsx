import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function MyScreen() {
  return (
    <PlaceholderScreen
      safeTop
      title="마이페이지"
      description="여행 기록, 후기 (담당: 인증·마이)"
      links={[{ label: '프로필 편집', href: '/profile/edit' }]}
    />
  );
}
