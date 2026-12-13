import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import {
  AvailabilityCalendar,
  type Availability,
} from '@/components/trip/availability-calendar';
import { Colors, FontSize, Spacing } from '@/constants/theme';

// TODO: 가능 날짜 API 가 생기면 useQuery 로 바꿉니다.
const SAMPLE_AVAILABILITY: Record<string, Availability> = {
  /* '2026-12-19': 'PARTIAL',
  '2026-12-20': 'PARTIAL',
  '2026-12-25': 'ALL',
  '2026-12-26': 'ALL',
  '2026-12-27': 'ALL', */
};

export default function DatesScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const [selectedDates, setSelectedDates] = useState<string[]>([]);

  const handleToggle = (date: string) => {
    setSelectedDates(previous =>
      previous.includes(date)
        ? previous.filter(item => item !== date)
        : [...previous, date],
    );
  };

  // TODO: 고른 날짜를 저장하는 API 와 생성 완료 화면이 생기면 연결합니다.
  const goToTrip = () => {
    router.replace({
      pathname: '/trips/[tripId]/course',
      params: { tripId },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <AppText style={styles.guide}>
          갈 수 있는 날을 모두 선택해 주세요.
        </AppText>
        <AvailabilityCalendar
          selectedDates={selectedDates}
          availability={SAMPLE_AVAILABILITY}
          onToggle={handleToggle}
        />
      </ScrollView>

      <View style={styles.actions}>
        <View style={styles.later}>
          <Button title="나중에" variant="secondary" onPress={goToTrip} />
        </View>
        <View style={styles.submit}>
          <Button
            title="날짜 선택"
            disabled={selectedDates.length === 0}
            onPress={goToTrip}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.md, gap: Spacing.md },
  guide: { fontSize: FontSize.body, color: Colors.textSecondary },
  actions: { flexDirection: 'row', gap: Spacing.sm, padding: Spacing.md },
  later: { flex: 1 },
  submit: { flex: 2 },
});
