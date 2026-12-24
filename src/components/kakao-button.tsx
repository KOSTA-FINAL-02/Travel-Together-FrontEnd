import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

// 카카오 로그인 버튼 공식 SVG(kakao_login_kr_large)의 말풍선 심볼입니다. 모양을 바꾸지 않습니다.
const KAKAO_SYMBOL =
  'M124.001 16.5225C120.422 16.5225 117.522 19.0037 117.522 22.0641C117.522 24.0312 118.722 25.7596 120.529 26.7423L119.918 29.2113C119.895 29.285 119.913 29.364 119.962 29.4184C119.998 29.457 120.046 29.478 120.093 29.478C120.134 29.478 120.174 29.464 120.208 29.4341L122.834 27.5144C123.212 27.5723 123.601 27.6039 123.999 27.6039C127.577 27.6039 130.478 25.1226 130.478 22.0623C130.478 19.002 127.578 16.5225 124.001 16.5225Z';

type KakaoButtonProps = {
  title: string;
  disabled?: boolean;
  /** false 이면 비활성화 시 동작만 막고 버튼을 흐리게 표시하지 않습니다. */
  dimWhenDisabled?: boolean;
  onPress: () => void;
};

/** 카카오 서비스로 이어지는 버튼. 카카오 로그인 large 버튼과 같은 모양입니다. */
export function KakaoButton({
  title,
  disabled,
  dimWhenDisabled = true,
  onPress,
}: KakaoButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.button,
            (pressed || (disabled && dimWhenDisabled)) && styles.dimmed,
          ]}
        >
          <Svg width={18} height={18} viewBox="117.5 16.5 13 13">
            <Path d={KAKAO_SYMBOL} fill={Colors.kakaoText} />
          </Svg>
          <AppText style={styles.label}>{title}</AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // 카카오 로그인 large 버튼의 규격(336×46, 모서리 8)을 따릅니다.
  button: {
    width: '100%',
    aspectRatio: 336 / 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.sm,
    backgroundColor: Colors.kakao,
  },
  dimmed: { opacity: 0.6 },
  label: {
    fontSize: FontSize.title,
    fontWeight: '600',
    color: Colors.kakaoText,
  },
});
