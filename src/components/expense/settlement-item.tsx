import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { formatWon } from '@/components/expense/format-won';
import { sumItems } from '@/components/expense/sum-items';
import { BANKS } from '@/constants/bank';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import type { Settlement } from '@/types/expense';

type SettlementItemProps = {
  settlement: Settlement;
  isDisabled: boolean;
  /** 최신 내역을 받지 못한 상태. 옛 금액으로 송금하지 않게 계좌를 숨깁니다. */
  isStale: boolean;
  onToggleDone: (completed: boolean) => void;
};

/** 상대 한 명의 정산 카드: 금액, 보낼 계좌, 카카오페이 버튼, 완료·되돌리기 */
export function SettlementItem({
  settlement,
  isDisabled,
  isStale,
  onToggleDone,
}: SettlementItemProps) {
  const { nickname, direction, completed } = settlement;
  const { member_name: name, bank_code: bankCode } = settlement;
  const accountNum = settlement.account_num;
  const [copyMessage, setCopyMessage] = useState<string | null>(null);

  // 완료·되돌리기는 받는 사람(또는 0원)만 할 수 있습니다. 보낼 쪽이 누르면 서버가 거절합니다.
  const isSender = direction === 'SEND';
  const sendTotal = sumItems(settlement, 'SEND');
  const receiveTotal = sumItems(settlement, 'RECEIVE');
  const hasSend = sendTotal > 0;
  const hasReceive = receiveTotal > 0;
  const rows = [
    { label: '받을 금액', value: receiveTotal },
    { label: '보낼 금액', value: sendTotal },
  ].filter(row => row.value > 0);

  const handleCopy = async (text: string) => {
    // 웹에서는 실패해도 예외 없이 false 를 돌려줄 수 있습니다.
    let isSuccess = false;
    try {
      isSuccess = await Clipboard.setStringAsync(text, {
        android: { isSensitive: true },
      });
    } catch {
      isSuccess = false;
    }
    setCopyMessage(
      isSuccess ? '계좌번호를 복사했어요.' : '계좌번호를 복사하지 못했어요.',
    );
  };

  return (
    <View style={styles.card}>
      <View style={styles.person}>
        <Image
          source={require('@/assets/images/home/member-avatar.png')}
          style={styles.avatar}
        />
        <AppText style={styles.nickname}>{nickname}</AppText>
      </View>

      <View style={styles.amounts}>
        {rows.map(row => (
          <View key={row.label} style={styles.row}>
            <AppText style={styles.label}>{row.label}</AppText>
            <AppText style={[styles.amount, completed && styles.doneAmount]}>
              {formatWon(row.value)}
            </AppText>
          </View>
        ))}
        {rows.length === 0 && (
          <AppText style={styles.label}>주고받을 금액이 없어요.</AppText>
        )}
      </View>

      {completed ? (
        <View style={styles.row}>
          <View style={styles.doneRow}>
            <Check color={Colors.blue} size={18} />
            <AppText style={styles.done}>
              {isSender
                ? '보냈어요'
                : direction === 'RECEIVE'
                  ? '받았어요'
                  : '완료했어요'}
            </AppText>
          </View>
          {!isSender && (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isDisabled }}
              disabled={isDisabled}
              hitSlop={Spacing.md}
              style={({ pressed }) => (pressed || isDisabled) && styles.dimmed}
              onPress={() => onToggleDone(false)}
            >
              <AppText style={styles.undo}>되돌리기</AppText>
            </Pressable>
          )}
        </View>
      ) : (
        <View style={styles.actionGroup}>
          {hasSend && (
            <Button
              title="카카오페이로 보내기"
              variant="kakao"
              size="lg"
              onPress={() => undefined}
            />
          )}
          {(hasReceive || !hasSend) && (
            <Button
              title="완료"
              variant="outline"
              size="lg"
              disabled={isDisabled}
              onPress={() => onToggleDone(true)}
            />
          )}
          {hasSend &&
            (isStale ? (
              <AppText style={styles.sub}>
                최신 내역을 불러온 뒤 계좌를 볼 수 있어요.
              </AppText>
            ) : bankCode === null || accountNum === null ? (
              <AppText style={styles.sub}>
                상대가 아직 계좌를 등록하지 않았어요.
              </AppText>
            ) : (
              <View style={styles.account}>
                <View style={styles.row}>
                  <View style={styles.accountText}>
                    <AppText selectable style={styles.accountNum}>
                      {BANKS.find(bank => bank.code === bankCode)?.label ??
                        bankCode}{' '}
                      {accountNum}
                    </AppText>
                    {name !== null && (
                      <AppText style={styles.sub}>예금주 {name}</AppText>
                    )}
                  </View>
                  <Button
                    title="복사"
                    variant="secondary"
                    onPress={() => handleCopy(accountNum)}
                  />
                </View>
                {copyMessage !== null && (
                  <AppText accessibilityRole="alert" style={styles.sub}>
                    {copyMessage}
                  </AppText>
                )}
              </View>
            ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.card,
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  person: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  avatar: { width: 35, height: 35, borderRadius: Radius.pill },
  nickname: {
    flexShrink: 1,
    fontSize: FontSize.title,
    fontWeight: '700',
    color: Colors.black,
  },
  amounts: {
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: Colors.divider,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  label: { fontSize: FontSize.body, color: Colors.textSecondary },
  amount: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.black },
  doneAmount: { color: Colors.textSecondary },
  doneRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  done: { fontSize: FontSize.md, fontWeight: '600', color: Colors.brand },
  undo: {
    fontSize: FontSize.body,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  dimmed: { opacity: 0.6 },
  actionGroup: { gap: Spacing.sm },
  account: {
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.background,
  },
  accountText: { flexShrink: 1, gap: Spacing.xs },
  accountNum: {
    fontSize: FontSize.body,
    fontWeight: '500',
    color: Colors.black,
  },
  sub: { fontSize: FontSize.xs, color: Colors.textSecondary },
});
