import { Square, SquareCheck } from 'lucide-react-native';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { AmountInput } from '@/components/expense/amount-input';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type ShareRowProps = {
  nickname: string;
  amount: number;
  isChecked: boolean;
  onToggle: () => void;
  onChangeAmount: (amount: number) => void;
};

/** 정산 한 줄: 체크, 아바타, 이름, 부담 금액 */
export function ShareRow({
  nickname,
  amount,
  isChecked,
  onToggle,
  onChangeAmount,
}: ShareRowProps) {
  const Icon = isChecked ? SquareCheck : Square;

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={`${nickname} 정산 포함`}
        accessibilityState={{ checked: isChecked }}
        hitSlop={Spacing.sm}
        onPress={onToggle}
      >
        <Icon color={Colors.main} size={20} />
      </Pressable>
      <Image
        source={require('@/assets/images/home/member-avatar.png')}
        style={styles.avatar}
      />
      <AppText style={styles.name}>{nickname}</AppText>
      <AmountInput
        variant="small"
        accessibilityLabel={`${nickname} 부담 금액`}
        value={amount}
        isDisabled={!isChecked}
        onChange={onChangeAmount}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  avatar: { width: 28, height: 28, borderRadius: Radius.pill },
  name: {
    flex: 1,
    fontSize: FontSize.title,
    fontWeight: '600',
    color: Colors.black,
  },
});
