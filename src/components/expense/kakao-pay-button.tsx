import { Alert, Linking } from 'react-native';

import { KakaoButton } from '@/components/kakao-button';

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
    <KakaoButton
      title="카카오페이 송금하기"
      disabled={disabled}
      // 재조회 중 동작은 막되 흐려지며 깜빡이지 않도록 시각적 비활성화를 분리합니다.
      dimWhenDisabled={false}
      onPress={handlePress}
    />
  );
}
