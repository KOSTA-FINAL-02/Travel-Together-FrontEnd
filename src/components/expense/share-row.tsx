import { Square, SquareCheck } from 'lucide-react-native';
import { StyleSheet, View, type TextInputProps } from 'react-native';

import { AppText } from '@/components/app-text';
import { AmountInput } from '@/components/expense/amount-input';
import { MemberAvatar } from '@/components/member-avatar';
import { PressableScale } from '@/components/pressable-scale';
import { Colors, FontSize, Spacing } from '@/constants/theme';

type ShareRowProps = {
  memberId: number;
  nickname: string;
  amount: number;
  isChecked: boolean;
  /** 지출 금액을 넣기 전에는 나눌 돈이 없어 금액을 고칠 수 없습니다. */
  isAmountDisabled: boolean;
  onToggle: () => void;
  onChangeAmount: (amount: number) => void;
  onFocusAmount: TextInputProps['onFocus'];
};

/** 정산 한 줄: 체크, 아바타, 이름, 부담 금액 */
export function ShareRow({
  memberId,
  nickname,
  amount,
  isChecked,
  isAmountDisabled,
  onToggle,
  onChangeAmount,
  onFocusAmount,
}: ShareRowProps) {
  const Icon = isChecked ? SquareCheck : Square;

  return (
    <View style={styles.row}>
      <PressableScale
        feedback="fade"
        accessibilityRole="checkbox"
        accessibilityLabel={`${nickname} 정산 포함`}
        accessibilityState={{ checked: isChecked }}
        hitSlop={Spacing.sm}
        onPress={onToggle}
      >
        <Icon color={Colors.main} size={20} />
      </PressableScale>
      <MemberAvatar memberId={memberId} nickname={nickname} size={28} />
      <AppText style={styles.name}>{nickname}</AppText>
      <AmountInput
        variant="small"
        accessibilityLabel={`${nickname} 부담 금액`}
        value={amount}
        isDisabled={!isChecked || isAmountDisabled}
        onChange={onChangeAmount}
        onFocus={onFocusAmount}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  name: {
    flex: 1,
    fontSize: FontSize.title,
    fontWeight: '600',
    color: Colors.black,
  },
});
