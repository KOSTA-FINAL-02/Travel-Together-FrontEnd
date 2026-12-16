import { Check } from 'lucide-react-native';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { formatWon } from '@/components/expense/format-won';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import type { Settlement } from '@/types/expense';

type SettlementItemProps = {
  settlement: Settlement;
  onSend: () => void;
  onToggleDone: (isDone: boolean) => void;
};

/** 정산 한 건: 받는 사람, 금액, 카카오페이 송금 버튼과 완료 표시 */
export function SettlementItem({
  settlement,
  onSend,
  onToggleDone,
}: SettlementItemProps) {
  const { nickname, amount, is_done: isDone } = settlement;

  return (
    <View style={styles.item}>
      <View style={styles.header}>
        <View style={styles.person}>
          <Image
            source={require('@/assets/images/home/member-avatar.png')}
            style={styles.avatar}
          />
          <AppText style={styles.name}>{nickname}에게</AppText>
        </View>
        <AppText style={[styles.amount, isDone && styles.doneAmount]}>
          {formatWon(amount)}
        </AppText>
      </View>
      {isDone ? (
        <View style={styles.header}>
          <View style={styles.person}>
            <Check color={Colors.blue} size={18} />
            <AppText style={styles.sent}>보냈어요</AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            hitSlop={Spacing.sm}
            onPress={() => onToggleDone(false)}
          >
            <AppText style={styles.undo}>되돌리기</AppText>
          </Pressable>
        </View>
      ) : (
        <View style={styles.actions}>
          <View style={styles.send}>
            <Button
              title="카카오페이로 보내기"
              variant="kakao"
              size="lg"
              onPress={onSend}
            />
          </View>
          <View style={styles.complete}>
            <Button
              title="완료"
              variant="outline"
              size="lg"
              onPress={() => onToggleDone(true)}
            />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    gap: Spacing.md,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  person: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  avatar: { width: 35, height: 35, borderRadius: 18 },
  name: { fontSize: FontSize.body, fontWeight: '500', color: Colors.black },
  amount: { fontSize: FontSize.title, fontWeight: '700', color: Colors.black },
  doneAmount: { color: Colors.textSecondary },
  actions: { flexDirection: 'row', gap: Spacing.sm },
  send: { flex: 2 },
  complete: { flex: 1 },
  sent: { fontSize: FontSize.md, fontWeight: '600', color: Colors.blue },
  undo: {
    fontSize: FontSize.body,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
});
