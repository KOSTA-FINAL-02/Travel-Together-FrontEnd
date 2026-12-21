import * as Clipboard from 'expo-clipboard';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { MessageCircle, X } from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { TripSummaryCard } from '@/components/trip/trip-summary-card';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useTrip } from '@/hooks/use-trip';

export default function TripCreatedScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { data: trip, isPending, refetch } = useTrip(tripId);
  const [isCopied, setIsCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const goHome = () => router.dismissTo('/');

  if (isPending) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <ActivityIndicator color={Colors.textSecondary} />
      </SafeAreaView>
    );
  }

  // 방장만 초대 코드를 받습니다. 방금 만든 여행이면 항상 있어야 합니다.
  if (!trip?.invitation_code) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <View style={styles.content}>
          <AppText style={styles.heading}>
            여행 정보를 불러올 수 없어요.
          </AppText>
          <Button
            title="다시 불러오기"
            variant="secondary"
            onPress={() => void refetch()}
          />
          <Button title="홈으로 돌아가기" onPress={goHome} />
        </View>
      </SafeAreaView>
    );
  }

  const { trip_name: tripName, invitation_code: inviteCode } = trip;

  const handleCopy = async () => {
    // 웹에서는 실패해도 예외 없이 false 를 돌려줄 수 있습니다.
    let isSuccess = false;
    try {
      isSuccess = await Clipboard.setStringAsync(inviteCode);
    } catch {
      isSuccess = false;
    }
    setIsCopied(isSuccess);
    setErrorMessage(isSuccess ? '' : '코드를 복사하지 못했어요.');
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
          // 뒤로 가기가 이 초대 화면으로 돌아오지 않게 교체합니다.
          onPressSummary={() =>
            router.replace({
              pathname: '/trips/[tripId]/course',
              params: { tripId },
            })
          }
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
