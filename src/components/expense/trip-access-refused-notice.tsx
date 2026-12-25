import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useClearTripCache } from '@/hooks/use-trip';

type TripAccessRefusedNoticeProps = {
  tripId: string;
  /** true: 삭제된 여행(40403), false: 나갔거나 강퇴됨(40300) */
  isDeleted: boolean;
};

/** 더 볼 수 없는 여행일 때 지출 화면들이 대신 보여 주는 안내 */
export function TripAccessRefusedNotice({
  tripId,
  isDeleted,
}: TripAccessRefusedNoticeProps) {
  const clearTripCache = useClearTripCache(tripId);

  // 접근이 거절된 여행은 화면을 벗어나는 즉시 지출·정산·여행 캐시를 폐기합니다.
  useEffect(() => {
    clearTripCache();
  }, [clearTripCache]);

  return (
    <View style={styles.center}>
      <AppText style={styles.message}>
        {isDeleted ? '삭제된 여행이에요.' : '여행에서 나갔거나 내보내졌어요.'}
      </AppText>
      <Button
        title="홈으로"
        variant="secondary"
        onPress={() => router.dismissTo('/')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.background,
  },
  message: { fontSize: FontSize.body, color: Colors.textSecondary },
});
