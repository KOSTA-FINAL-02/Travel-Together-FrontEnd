import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

// 카카오 로그인 버튼 공식 SVG(kakao_login_kr_large)의 말풍선 심볼입니다. 모양을 바꾸지 않습니다.
const KAKAO_SYMBOL =
  'M124.001 16.5225C120.422 16.5225 117.522 19.0037 117.522 22.0641C117.522 24.0312 118.722 25.7596 120.529 26.7423L119.918 29.2113C119.895 29.285 119.913 29.364 119.962 29.4184C119.998 29.457 120.046 29.478 120.093 29.478C120.134 29.478 120.174 29.464 120.208 29.4341L122.834 27.5144C123.212 27.5723 123.601 27.6039 123.999 27.6039C127.577 27.6039 130.478 25.1226 130.478 22.0623C130.478 19.002 127.578 16.5225 124.001 16.5225Z';

type KakaoPayButtonProps = {
  bankCode: string;
  accountNum: string;
  amount: number;
  disabled: boolean;
};

/** 받는 사람의 계좌와 금액을 채워 카카오톡의 카카오페이 송금 화면을 엽니다. */
export function KakaoPayButton({
  bankCode,
  accountNum,
  amount,
  disabled,
}: KakaoPayButtonProps) {
  const handlePress = async () => {
    // 계좌번호의 하이픈과 공백은 빼고 보냅니다.
    const url =
      'kakaotalk://kakaopay/money/to/bank' +
      `?bank_code=${encodeURIComponent(bankCode)}` +
      `&bank_account_number=${accountNum.replace(/\D/g, '')}` +
      `&amount=${amount}`;
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(
        '카카오톡을 열지 못했어요',
        '카카오톡이 설치되어 있는지 확인하거나 계좌번호를 복사해 송금해 주세요.',
      );
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={handlePress}
    >
      {({ pressed }) => (
        <View style={[styles.button, (pressed || disabled) && styles.dimmed]}>
          <Svg width={18} height={18} viewBox="117.5 16.5 13 13">
            <Path d={KAKAO_SYMBOL} fill={Colors.kakaoText} />
          </Svg>
          <AppText style={styles.label}>카카오페이 송금하기</AppText>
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
