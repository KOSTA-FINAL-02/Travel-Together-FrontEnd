import { Link, Stack, useLocalSearchParams } from 'expo-router';
import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { AssistantAvatar } from '@/components/assistant-avatar';
import { TopTabIndicator } from '@/components/top-tab-indicator';
import { TopTabButton } from '@/components/top-tab-button';
import { ASSISTANT_NAME, ASSISTANT_TITLE } from '@/constants/assistant';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import { useRemovedFromTrip, useSocketConnection } from '@/hooks/use-socket';
import { useRefreshTripOnScreenChange, useTrip } from '@/hooks/use-trip';

const TABS = [
  { name: 'course', label: '코스', pathname: '/trips/[tripId]/course' },
  { name: 'expenses', label: '지출', pathname: '/trips/[tripId]/expenses' },
  { name: 'chat', label: '채팅', pathname: '/trips/[tripId]/chat' },
  { name: 'detail', label: '상세', pathname: '/trips/[tripId]/detail' },
] as const;

const TAB_NAMES = ['course', 'expenses', 'chat', 'detail'] as const;

/** 안드로이드 헤더 버튼 안의 AI 비서 얼굴 지름 */
const ASSISTANT_ICON_SIZE = 24;

export default function TripTabsLayout() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { data: trip } = useTrip(tripId);
  // 탭을 옮기거나 다른 화면에서 돌아올 때마다 여행 정보를 다시 받아, 다른 구성원이 바꾼 이름·날짜를 맞춥니다.
  useRefreshTripOnScreenChange(tripId);
  // 여행방에 있는 동안 실시간 기능(채팅 등)에 쓰는 웹소켓 연결을 유지합니다.
  useSocketConnection();
  // 이 여행에서 나갔거나 강퇴되면 알리고 홈으로 돌아갑니다.
  useRemovedFromTrip(tripId);

  return (
    <>
      <Stack.Screen
        options={{
          title: trip?.trip_name ?? '여행',
          headerRight: () => (
            <Link
              href={{
                pathname: '/trips/[tripId]/chatbot',
                params: { tripId },
              }}
              asChild
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={ASSISTANT_TITLE}
                hitSlop={8}
                style={styles.assistant}
              >
                {({ pressed }) =>
                  // 아이폰은 헤더 버튼에 둥근 배경을 시스템이 깔아 줘 얼굴만으로도 버튼으로 보입니다.
                  Platform.OS === 'ios' ? (
                    <AssistantAvatar />
                  ) : (
                    <View
                      style={[
                        styles.assistantButton,
                        pressed && styles.pressed,
                      ]}
                    >
                      <AssistantAvatar size={ASSISTANT_ICON_SIZE} />
                      <AppText style={styles.assistantLabel}>
                        {ASSISTANT_NAME}
                      </AppText>
                    </View>
                  )
                }
              </Pressable>
            </Link>
          ),
        }}
      />
      {/* 안드로이드의 뒤로 가기가 첫 탭(코스)을 거치지 않고 바로 여행을 나가게 합니다. */}
      <Tabs options={{ backBehavior: 'none' }}>
        <TabList style={styles.tabList}>
          {TABS.map(tab => (
            <TabTrigger
              key={tab.name}
              name={tab.name}
              href={{ pathname: tab.pathname, params: { tripId } }}
              asChild
            >
              <TopTabButton label={tab.label} />
            </TabTrigger>
          ))}
        </TabList>
        <TopTabIndicator names={TAB_NAMES} />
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
  // 웹 헤더는 오른쪽 여백이 없어 화면 끝에 붙습니다.
  assistant: { marginRight: Platform.select({ web: Spacing.md, default: 0 }) },
  assistantButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.xs,
    paddingLeft: Spacing.xs,
    paddingRight: Spacing.sm + Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.stroke,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  assistantLabel: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.blue,
  },
  pressed: { opacity: 0.6 },
});
