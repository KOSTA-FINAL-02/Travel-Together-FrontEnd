import * as Clipboard from 'expo-clipboard';
import { router, Stack } from 'expo-router';
import { MessageCircle, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { TripSummaryCard } from '@/components/trip/trip-summary-card';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useTripFormStore } from '@/stores/trip-form-store';

// TODO: 모임 생성 API 가 생기면 서버가 준 여행 정보와 초대 코드를 씁니다.
const SAMPLE_TRIP = {
  tripName: '제주 3박 4일 우정여행',
  inviteCode: 'TRIP1234',
  dDay: 7,
  start: { date: '12.18', weekday: '목요일' },
  end: { date: '12.21', weekday: '일요일' },
};

export default function TripCreatedScreen() {
  const enteredName = useTripFormStore(state => state.answers.tripName);
  const [isCopied, setIsCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const { inviteCode, dDay, start, end } = SAMPLE_TRIP;
  const tripName = enteredName ?? SAMPLE_TRIP.tripName;

  const handleCopy = async () => {
    try {
      await Clipboard.setStringAsync(inviteCode);
      setIsCopied(true);
      setErrorMessage('');
    } catch {
      setErrorMessage('코드를 복사하지 못했어요.');
    }
  };

  // TODO: 카카오 연동 방식이 정해지면 카카오톡 공유로 바꿉니다.
  const handleInvite = async () => {
    try {
      await Share.share({
        message: `'${tripName}'에 초대해요. 초대 코드: ${inviteCode}`,
      });
      setErrorMessage('');
    } catch {
      setErrorMessage('공유 창을 열지 못했어요. 코드를 복사해 주세요.');
    }
  };

  const goHome = () => router.dismissTo('/');

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <Stack.Screen
        options={{
          title: tripName,
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="닫기"
              hitSlop={Spacing.md}
              onPress={goHome}
            >
              <X size={22} color={Colors.text} />
            </Pressable>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <AppText accessibilityRole="header" style={styles.heading}>
          새로운 여행이 시작되었습니다.
        </AppText>
        <TripSummaryCard
          tripName={tripName}
          dDay={dDay}
          start={start}
          end={end}
        >
          <View style={styles.actions}>
            <Button
              title="카카오톡으로 친구 초대하기"
              variant="kakao"
              icon={
                <MessageCircle
                  size={20}
                  color={Colors.text}
                  fill={Colors.text}
                />
              }
              onPress={handleInvite}
            />
            <Button
              title={isCopied ? '복사했어요' : '코드 복사하기'}
              onPress={handleCopy}
            />
            {errorMessage ? (
              <AppText style={styles.error}>{errorMessage}</AppText>
            ) : null}
          </View>
        </TripSummaryCard>
      </ScrollView>
      <View style={styles.bottom}>
        <Button title="홈으로 돌아가기" variant="secondary" onPress={goHome} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.md, gap: Spacing.md },
  heading: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
  actions: { gap: Spacing.sm },
  error: { fontSize: FontSize.sm, color: Colors.danger },
  bottom: { padding: Spacing.md },
});
