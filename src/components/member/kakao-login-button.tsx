import { Image } from 'expo-image';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';

// 카카오가 제공하는 large 버튼 이미지(336×46)입니다. 디자인 가이드에 따라 색·문구·비율을 바꾸지 않습니다.
const KAKAO_LOGIN = require('@/assets/images/auth/kakao-login.png');

type KakaoLoginButtonProps = {
  isPending: boolean;
  disabled: boolean;
  onPress: () => void;
};

export function KakaoLoginButton({
  isPending,
  disabled,
  onPress,
}: KakaoLoginButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="카카오 로그인"
      accessibilityState={{ disabled, busy: isPending }}
      disabled={disabled}
      hitSlop={Spacing.sm}
      onPress={onPress}
    >
      {({ pressed }) => (
        <View style={(pressed || disabled) && styles.dimmed}>
          <Image source={KAKAO_LOGIN} style={styles.image} />
          {isPending ? (
            <ActivityIndicator
              color={Colors.kakaoText}
              style={styles.indicator}
            />
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dimmed: { opacity: 0.6 },
  image: { width: '100%', aspectRatio: 336 / 46 },
  indicator: { position: 'absolute', top: 0, bottom: 0, right: Spacing.md },
});
