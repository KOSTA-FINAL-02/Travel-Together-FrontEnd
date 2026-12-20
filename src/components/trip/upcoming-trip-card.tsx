import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { MemberAvatar } from '@/components/member/member-avatar';
import { TripSummaryCard } from '@/components/trip/trip-summary-card';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useLoginGuard } from '@/hooks/use-login-guard';
import type { TripMemberSummary } from '@/types/trip';

type TripDate = { date: string; weekday: string };

type UpcomingTripCardProps = {
  tripId: string;
  tripName: string;
  /** 날짜를 정하기 전에는 비워 둡니다. */
  dDay?: number;
  start?: TripDate;
  end?: TripDate;
  /** 참여 중인 구성원. 닉네임 첫 글자로 아바타를 그립니다. */
  members: TripMemberSummary[];
};

export function UpcomingTripCard({
  tripId,
  members,
  ...summary
}: UpcomingTripCardProps) {
  const pushWithLogin = useLoginGuard();

  // 카드 어디를 눌러도 해당 여행으로 갑니다.
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() =>
        pushWithLogin({
          pathname: '/trips/[tripId]/course',
          params: { tripId },
        })
      }
    >
      {({ pressed }) => (
        <View style={pressed && styles.pressed}>
          <TripSummaryCard {...summary}>
            <View style={styles.footer}>
              <View
                style={styles.members}
                accessible
                accessibilityLabel={`참여 인원 ${members.length}명`}
              >
                {members.map((member, index) => (
                  <View
                    key={member.member_id}
                    style={index > 0 && styles.overlapped}
                  >
                    <MemberAvatar
                      memberId={member.member_id}
                      nickname={member.nickname}
                      size={35}
                    />
                  </View>
                ))}
              </View>
              <AppText style={styles.link}>코스 보기</AppText>
            </View>
          </TripSummaryCard>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.6 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  members: { flexDirection: 'row' },
  overlapped: { marginLeft: -10 },
  link: { fontSize: FontSize.body, color: Colors.brand },
});
