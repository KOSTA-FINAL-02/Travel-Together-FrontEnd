import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { MemberAvatar } from '@/components/member-avatar';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import type { GetAvailableDatesResponse } from '@/types/trip';

const AVATAR_SIZE = 24;

type MemberDateStatusProps = {
  members: { member_id: number; nickname: string }[];
  /** 서버에 저장된 구성원들의 날짜 */
  availableDates: GetAvailableDatesResponse;
};

/** 누가 갈 수 있는 날을 골랐고 누가 아직인지 보여 주는 목록 */
export function MemberDateStatus({
  members,
  availableDates,
}: MemberDateStatusProps) {
  const pickedIds = new Set(
    availableDates
      .filter(item => item.dates.length > 0)
      .map(item => item.member_id),
  );
  const pickedCount = members.filter(member =>
    pickedIds.has(member.member_id),
  ).length;

  return (
    <View style={styles.container}>
      <AppText style={styles.title}>
        날짜를 고른 사람 {pickedCount}/{members.length}명
      </AppText>
      <View style={styles.list}>
        {members.map(member => {
          const hasPicked = pickedIds.has(member.member_id);
          return (
            <View key={member.member_id} accessible style={styles.member}>
              <View style={!hasPicked && styles.pending}>
                <MemberAvatar
                  memberId={member.member_id}
                  nickname={member.nickname}
                  size={AVATAR_SIZE}
                />
              </View>
              <AppText numberOfLines={1} style={styles.nickname}>
                {member.nickname}
              </AppText>
              <AppText style={[styles.status, hasPicked && styles.picked]}>
                {hasPicked ? '선택함' : '아직'}
              </AppText>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.sm },
  title: { fontSize: FontSize.body, fontWeight: '600', color: Colors.text },
  list: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: Spacing.sm,
    columnGap: Spacing.md,
  },
  member: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    maxWidth: '100%',
  },
  pending: { opacity: 0.4 },
  nickname: {
    flexShrink: 1,
    fontSize: FontSize.sm,
    color: Colors.text,
  },
  status: { fontSize: FontSize.xs, color: Colors.textSecondary },
  picked: { fontWeight: '600', color: Colors.brand },
});
