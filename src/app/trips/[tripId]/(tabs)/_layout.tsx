import { Link, router, Stack, useLocalSearchParams } from 'expo-router';
import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import {
  type GestureResponderEvent,
  Pressable,
  StyleSheet,
} from 'react-native';

import { AppText } from '@/components/app-text';
import { TopTabButton } from '@/components/top-tab-button';
import { Colors, FontSize } from '@/constants/theme';
import { confirmLeaveCourseDraft } from '@/hooks/use-course-draft';
import { useSocketConnection } from '@/hooks/use-socket';
import { useTrip } from '@/hooks/use-trip';

const TABS = [
  { name: 'course', label: '코스', pathname: '/trips/[tripId]/course' },
  { name: 'expenses', label: '지출', pathname: '/trips/[tripId]/expenses' },
  { name: 'chat', label: '채팅', pathname: '/trips/[tripId]/chat' },
  { name: 'detail', label: '상세', pathname: '/trips/[tripId]/detail' },
] as const;

type Tab = (typeof TABS)[number];

export default function TripTabsLayout() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { data: trip } = useTrip(tripId);
  // 여행방에 있는 동안 실시간 기능(채팅 등)에 쓰는 웹소켓 연결을 유지합니다.
  useSocketConnection();

  // 코스에 저장하지 않은 변경이 있으면 다른 탭으로 가기 전에 묻습니다.
  // [나가기]를 누르면 초안을 버리고 그 탭으로 이동합니다. (누르기·꾹 누르기 모두)
  function handlePressTab(event: GestureResponderEvent, tab: Tab) {
    if (tab.name === 'course') return;
    const isBlocked = confirmLeaveCourseDraft(Number(tripId), () =>
      router.navigate({ pathname: tab.pathname, params: { tripId } }),
    );
    if (isBlocked) event.preventDefault();
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: trip?.trip_name ?? '모임명',
          headerRight: () => (
            <Link
              href={{
                pathname: '/trips/[tripId]/chatbot',
                params: { tripId },
              }}
              asChild
            >
              <Pressable accessibilityRole="button" hitSlop={8}>
                <AppText style={styles.chatbot}>AI 비서</AppText>
              </Pressable>
            </Link>
          ),
        }}
      />
      <Tabs>
        <TabList style={styles.tabList}>
          {TABS.map(tab => (
            <TabTrigger
              key={tab.name}
              name={tab.name}
              href={{ pathname: tab.pathname, params: { tripId } }}
              asChild
              onPress={event => handlePressTab(event, tab)}
              onLongPress={event => handlePressTab(event, tab)}
            >
              <TopTabButton label={tab.label} />
            </TabTrigger>
          ))}
        </TabList>
        <TabSlot style={styles.tabSlot} />
      </Tabs>
    </>
  );
}

const styles = StyleSheet.create({
  tabList: { backgroundColor: Colors.surface },
  // TabSlot 은 기본으로 내용만큼 늘어납니다. 남은 높이 안에 가둬야
  // 탭 화면의 목록이 스크롤됩니다.
  tabSlot: { flexShrink: 1, flexBasis: 0 },
  chatbot: { fontSize: FontSize.md, fontWeight: '600', color: Colors.blue },
});
