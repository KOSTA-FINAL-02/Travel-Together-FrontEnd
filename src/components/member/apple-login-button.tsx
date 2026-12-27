import {
  AppleAuthenticationButton,
  AppleAuthenticationButtonStyle,
  AppleAuthenticationButtonType,
} from 'expo-apple-authentication';
import { Platform, StyleSheet, View } from 'react-native';

import { Radius, SOCIAL_BUTTON_HEIGHT } from '@/constants/theme';

type AppleLoginButtonProps = {
  isPending: boolean;
  disabled: boolean;
  onPress: () => void;
};

/**
 * Apple 이 제공하는 로그인 버튼. iOS 에서만 보입니다.
 * 심사 기준(HIG)에 따라 색·문구를 바꾸거나 버튼 위에 다른 것을 겹치지 않습니다.
 * 다른 로그인 버튼보다 작지 않아야 하고, 스크롤하지 않아도 보여야 합니다.
 */
export function AppleLoginButton({
  isPending,
  disabled,
  onPress,
}: AppleLoginButtonProps) {
  if (Platform.OS !== 'ios') return null;

  return (
    <View
      // Apple 버튼에는 disabled 가 없어 바깥에서 막습니다.
      pointerEvents={disabled ? 'none' : 'auto'}
      accessibilityState={{ disabled, busy: isPending }}
      style={disabled && styles.dimmed}
    >
      <AppleAuthenticationButton
        buttonType={AppleAuthenticationButtonType.SIGN_IN}
        buttonStyle={AppleAuthenticationButtonStyle.BLACK}
        cornerRadius={Radius.sm}
        onPress={onPress}
        style={styles.button}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  dimmed: { opacity: 0.6 },
  // 카카오 버튼과 같은 높이입니다. 크기를 정하지 않으면 버튼이 보이지 않습니다.
  button: { width: '100%', height: SOCIAL_BUTTON_HEIGHT },
});
