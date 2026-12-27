import { Image } from 'expo-image';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { PressableScale } from '@/components/pressable-scale';
import {
  Colors,
  Radius,
  SOCIAL_BUTTON_HEIGHT,
  Spacing,
} from '@/constants/theme';

// 카카오가 제공하는 large 버튼 이미지(336×46)입니다. 디자인 가이드에 따라 색·문구·비율을 바꾸지 않습니다.
// 화면이 넓으면 이미지는 가운데에 두고, 남는 곳을 이미지와 같은 노란색으로 채웁니다.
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
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel="카카오 로그인"
      accessibilityState={{ disabled, busy: isPending }}
      disabled={disabled}
      hitSlop={Spacing.sm}
      onPress={onPress}
      style={[styles.button, disabled && styles.dimmed]}
    >
      <Image source={KAKAO_LOGIN} contentFit="contain" style={styles.image} />
      {isPending ? (
        <ActivityIndicator color={Colors.kakaoText} style={styles.indicator} />
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    height: SOCIAL_BUTTON_HEIGHT,
    borderRadius: Radius.sm,
    backgroundColor: Colors.kakao,
  },
  dimmed: { opacity: 0.6 },
  image: { width: '100%', height: '100%' },
  indicator: { position: 'absolute', top: 0, bottom: 0, right: Spacing.md },
});
