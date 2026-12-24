import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { MemberAvatar } from '@/components/member-avatar';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';

type MyProfileCardProps = {
  memberId: number;
  nickname: string;
  /** 다가오는 여행 수. 아직 모르면 null */
  upcomingCount: number | null;
  /** 다녀온 여행 수. 아직 모르면 null */
  completedCount: number | null;
};

/** 마이페이지 맨 위의 내 프로필(닉네임 오른쪽 끝에 회원정보 수정 버튼)과 여행 수 */
export function MyProfileCard({
  memberId,
  nickname,
  upcomingCount,
  completedCount,
}: MyProfileCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.profile}>
        <MemberAvatar memberId={memberId} nickname={nickname} size={64} />
        <AppText style={styles.nickname} numberOfLines={1}>
          {nickname}
        </AppText>
        <Button
          title="회원정보 수정"
          variant="outline"
          size="sm"
          onPress={() => router.push('/profile/edit')}
        />
      </View>
      <View style={styles.stats}>
        <View style={styles.stat}>
          <AppText style={styles.count}>{upcomingCount ?? '-'}</AppText>
          <AppText style={styles.label}>다가오는 여행</AppText>
        </View>
        <View style={[styles.stat, styles.rightStat]}>
          <AppText style={styles.count}>{completedCount ?? '-'}</AppText>
          <AppText style={styles.label}>다녀온 여행</AppText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.md,
    gap: Spacing.md,
    borderRadius: Radius.card,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  profile: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  nickname: {
    flex: 1,
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.text,
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  stat: { flex: 1, alignItems: 'center', gap: Spacing.xs },
  // 구분선을 오른쪽 칸의 왼쪽 테두리로 그려, 두 칸이 정확히 반반이 됩니다.
  rightStat: { borderLeftWidth: 1, borderLeftColor: Colors.divider },
  count: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.brand },
  label: { fontSize: FontSize.sm, color: Colors.textSecondary },
});
