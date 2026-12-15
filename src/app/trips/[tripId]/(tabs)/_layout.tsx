import { Link, Stack, useLocalSearchParams } from 'expo-router';
import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { Pressable, StyleSheet } from 'react-native';

import { AppText } from '@/components/app-text';
import { TopTabButton } from '@/components/top-tab-button';
import { Colors, FontSize } from '@/constants/theme';
import { useTrip } from '@/hooks/use-trip';

const TABS = [
  { name: 'course', label: '코스', pathname: '/trips/[tripId]/course' },
  { name: 'expenses', label: '지출', pathname: '/trips/[tripId]/expenses' },
  { name: 'chat', label: '채팅', pathname: '/trips/[tripId]/chat' },
  { name: 'detail', label: '상세', pathname: '/trips/[tripId]/detail' },
] as const;

export default function TripTabsLayout() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { data: trip } = useTrip(tripId);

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
            >
              <TopTabButton label={tab.label} />
            </TabTrigger>
          ))}
        </TabList>
        <TabSlot />
      </Tabs>
    </>
  );
}

const styles = StyleSheet.create({
  tabList: { backgroundColor: Colors.surface },
  chatbot: { fontSize: FontSize.md, fontWeight: '600', color: Colors.blue },
});
