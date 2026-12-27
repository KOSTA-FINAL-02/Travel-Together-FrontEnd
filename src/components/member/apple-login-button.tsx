import {
  AppleAuthenticationButton,
  AppleAuthenticationButtonStyle,
  AppleAuthenticationButtonType,
} from 'expo-apple-authentication';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';

type AppleLoginButtonProps = {
  isPending: boolean;
  disabled: boolean;
  onPress: () => void;
};

/** Apple 이 제공하는 로그인 버튼. iOS 에서만 보입니다. 디자인 가이드에 따라 색과 문구를 바꾸지 않습니다. */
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
      {isPending ? (
        <ActivityIndicator color={Colors.surface} style={styles.indicator} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dimmed: { opacity: 0.6 },
  // 카카오 버튼과 같은 비율입니다. 크기를 정하지 않으면 버튼이 보이지 않습니다.
  button: { width: '100%', aspectRatio: 336 / 46 },
  indicator: { position: 'absolute', top: 0, bottom: 0, right: Spacing.md },
});
