import { router } from 'expo-router';
import { CalendarCheck, MapPinned, Wallet } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { MemberAvatar } from '@/components/member-avatar';
import { JoinTripCard } from '@/components/trip/join-trip-card';
import { getEndDate, toDateKey } from '@/components/trip/trip-date-candidates';
import { getTripSchedule } from '@/components/trip/trip-schedule';
import { TripSummaryCard } from '@/components/trip/trip-summary-card';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useRequireLogin } from '@/hooks/use-login-guard';

const SAMPLE_MEMBERS = [
  { memberId: 0, nickname: '지민' },
  { memberId: 1, nickname: '서준' },
  { memberId: 3, nickname: '하은' },
];
/** 예시 여행은 언제 봐도 2주 뒤에 떠나는 2박 3일입니다. */
const SAMPLE_DAYS_LEFT = 14;
const SAMPLE_DURATION = 3;

const FEATURES = [
  {
    icon: CalendarCheck,
    title: '날짜 정하기',
    text: '서로 되는 날을 모아 여행 날짜를 정해요',
  },
  {
    icon: MapPinned,
    title: '코스 짜기',
    text: '가고 싶은 곳을 담아 일정을 함께 만들어요',
  },
  {
    icon: Wallet,
    title: '정산하기',
    text: '쓴 돈을 기록하면 나눌 금액을 계산해요',
  },
];

function getSampleSchedule() {
  const start = new Date();
  start.setDate(start.getDate() + SAMPLE_DAYS_LEFT);
  const startKey = toDateKey(start);
  return getTripSchedule(startKey, getEndDate(startKey, SAMPLE_DURATION));
}

/** 로그인하지 않았을 때 홈에 보이는 앱 소개. 예시 여행 카드는 누를 수 없습니다. */
export function TripGuestIntro() {
  const [schedule] = useState(getSampleSchedule);
  const insets = useSafeAreaInsets();
  const requireLogin = useRequireLogin();

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        // 하단 탭 바에 마지막 요소가 가리지 않게 그만큼 더 스크롤합니다.
        { paddingBottom: Spacing.md + insets.bottom },
      ]}
    >
      <AppText accessibilityRole="header" style={styles.greeting}>
        친구들과 떠날 여행을{'\n'}한곳에서 준비해요
      </AppText>

      <View
        accessible
        accessibilityLabel="예시 여행 카드. 여행 이름과 날짜, 함께 가는 친구를 한눈에 볼 수 있어요."
      >
        <TripSummaryCard tripName="제주도 여행" {...schedule}>
          <View style={styles.members}>
            {SAMPLE_MEMBERS.map((member, index) => (
              <View
                key={member.memberId}
                style={index > 0 && styles.overlapped}
              >
                <MemberAvatar {...member} size={35} />
              </View>
            ))}
          </View>
        </TripSummaryCard>
      </View>

      <View style={styles.features}>
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <View key={title} style={styles.feature}>
            <Icon size={24} color={Colors.brand} />
            <View style={styles.featureTexts}>
              <AppText style={styles.featureTitle}>{title}</AppText>
              <AppText style={styles.featureText}>{text}</AppText>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.actions}>
        <Button
          size="lg"
          title="로그인하고 시작하기"
          onPress={() => router.push('/login')}
        />
        {/* 로그인 전이라 코드 입력 창 대신 로그인 안내만 띄웁니다. */}
        <JoinTripCard onPress={() => requireLogin(() => {})} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, gap: Spacing.lg },
  greeting: {
    fontSize: FontSize.xl,
    lineHeight: 32,
    fontWeight: '700',
    color: Colors.text,
  },
  actions: { gap: Spacing.sm + Spacing.xs },
  members: { flexDirection: 'row' },
  overlapped: { marginLeft: -10 },
  features: { gap: Spacing.md, paddingHorizontal: Spacing.sm },
  feature: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  featureTexts: { flex: 1, gap: Spacing.xs },
  featureTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text,
  },
  featureText: { fontSize: FontSize.body, color: Colors.textSecondary },
});
