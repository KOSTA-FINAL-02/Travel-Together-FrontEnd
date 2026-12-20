import { KeyRound } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { JoinTripSheet } from '@/components/trip/join-trip-sheet';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { useRequireLogin } from '@/hooks/use-login-guard';

/** 홈의 "새 여행 시작하기" 아래에서, 받은 초대 코드로 여행에 참여하는 버튼 */
export function JoinTripCard() {
  const [isJoining, setIsJoining] = useState(false);
  const runWithLogin = useRequireLogin();

  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => runWithLogin(() => setIsJoining(true))}
      >
        {({ pressed }) => (
          <View style={[styles.card, pressed && styles.pressed]}>
            <KeyRound size={20} color={Colors.brand} />
            <AppText style={styles.title}>코드로 여행 참여하기</AppText>
          </View>
        )}
      </Pressable>
      {isJoining && <JoinTripSheet onClose={() => setIsJoining(false)} />}
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    minHeight: 52,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    backgroundColor: Colors.surface,
  },
  pressed: { opacity: 0.6 },
  title: { fontSize: FontSize.body, fontWeight: '600', color: Colors.text },
});
