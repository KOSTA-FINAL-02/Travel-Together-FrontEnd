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
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import type { Settlement } from '@/types/expense';

type SettlementItemProps = {
  settlement: Settlement;
  isDisabled: boolean;
  /** 최신 내역을 받지 못한 상태. 옛 금액으로 송금하지 않게 계좌를 숨깁니다. */
  isStale: boolean;
  onToggleDone: (completed: boolean) => void;
};

/** 상대 한 명과의 정산: 금액, 보낼 계좌, 카카오페이 버튼 및 완료·되돌리기 */
export function SettlementItem({
  settlement,
  isDisabled,
  isStale,
  onToggleDone,
}: SettlementItemProps) {
  const { nickname, direction, amount, completed } = settlement;
  const { member_name: name, bank_code: bankCode } = settlement;
  const accountNum = settlement.account_num;
  const [copyMessage, setCopyMessage] = useState<string | null>(null);

  // 완료·되돌리기는 서버에서 받는 사람(또는 0원)에게 허용됩니다.
  const canUndo = direction !== 'SEND';
  const sendTotal = sumItems(settlement, 'SEND');
  const receiveTotal = sumItems(settlement, 'RECEIVE');
  const hasReceive = receiveTotal > 0;
  const hasSend = sendTotal > 0;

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
    <View style={styles.item}>
      {/* 상대 멤버 헤더 */}
      <View style={styles.person}>
        <Image
          source={require('@/assets/images/home/member-avatar.png')}
          style={styles.avatar}
        />
        <AppText style={styles.nickname}>{nickname}</AppText>
      </View>

      {/* 받을 금액 섹션 */}
      {hasReceive && (
        <View style={styles.section}>
          <View style={styles.header}>
            <AppText style={styles.sectionLabel}>받기</AppText>
            <AppText style={[styles.amount, completed && styles.doneAmount]}>
              {formatWon(receiveTotal)}
            </AppText>
          </View>
          {completed ? (
            <View style={styles.header}>
              <View style={styles.doneRow}>
                <Check color={Colors.blue} size={18} />
                <AppText style={styles.done}>받았어요</AppText>
              </View>
              {canUndo && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isDisabled }}
                  disabled={isDisabled}
                  hitSlop={Spacing.sm}
                  onPress={() => onToggleDone(false)}
                >
                  <AppText style={styles.undo}>되돌리기</AppText>
                </Pressable>
              )}
            </View>
          ) : (
            <Button
              title="완료"
              variant="outline"
              size="lg"
              disabled={isDisabled}
              onPress={() => onToggleDone(true)}
            />
          )}
        </View>
      )}

      {/* 받을 금액과 보낼 금액이 모두 있으면 구분선을 둡니다. */}
      {hasReceive && hasSend && <View style={styles.sectionDivider} />}

      {/* 보낼 금액 섹션 */}
      {hasSend && (
        <View style={styles.section}>
          <View style={styles.header}>
            <AppText style={styles.sectionLabel}>보내기</AppText>
            <AppText style={[styles.amount, completed && styles.doneAmount]}>
              {formatWon(sendTotal)}
            </AppText>
          </View>
          {completed ? (
            <View style={styles.doneRow}>
              <Check color={Colors.blue} size={18} />
              <AppText style={styles.done}>받았어요</AppText>
            </View>
          ) : (
            <View style={styles.actionGroup}>
              <Button
                title="카카오페이로 보내기"
                variant="kakao"
                size="lg"
                onPress={() => undefined}
              />
              <AppText style={styles.sub}>
                받는 사람이 완료하면 정산이 끝나요.
              </AppText>
              {isStale ? (
                <AppText style={styles.sub}>
                  최신 내역을 불러온 뒤 계좌를 볼 수 있어요.
                </AppText>
              ) : bankCode === null || accountNum === null ? (
                <AppText style={styles.sub}>
                  상대가 아직 계좌를 등록하지 않았어요.
                </AppText>
              ) : (
                <View style={styles.account}>
                  <View style={styles.header}>
                    <View style={styles.accountText}>
                      <AppText selectable style={styles.name}>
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
              )}
            </View>
          )}
        </View>
      )}

      {/* 주고받을 금액이 모두 0원인 경우 */}
      {!hasReceive && !hasSend && (
        <View style={styles.section}>
          <View style={styles.header}>
            <AppText style={styles.sub}>주고받을 금액 없음</AppText>
            <AppText style={[styles.amount, completed && styles.doneAmount]}>
              {formatWon(amount)}
            </AppText>
          </View>
          {completed ? (
            <View style={styles.header}>
              <View style={styles.doneRow}>
                <Check color={Colors.blue} size={18} />
                <AppText style={styles.done}>받았어요</AppText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: isDisabled }}
                disabled={isDisabled}
                hitSlop={Spacing.sm}
                onPress={() => onToggleDone(false)}
              >
                <AppText style={styles.undo}>되돌리기</AppText>
              </Pressable>
            </View>
          ) : (
            <Button
              title="완료"
              variant="outline"
              size="lg"
              disabled={isDisabled}
              onPress={() => onToggleDone(true)}
            />
          )}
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
    gap: Spacing.sm,
  },
  person: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  nickname: {
    flexShrink: 1,
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.black,
  },
  section: { gap: Spacing.sm },
  sectionLabel: {
    fontSize: FontSize.title,
    fontWeight: '600',
    color: Colors.black,
  },
  sectionDivider: {
    height: 1,
    backgroundColor: Colors.divider,
  },
  doneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  avatar: { width: 35, height: 35, borderRadius: Radius.pill },
  name: {
    flexShrink: 1,
    fontSize: FontSize.body,
    fontWeight: '500',
    color: Colors.black,
  },
  amount: { fontSize: FontSize.title, fontWeight: '700', color: Colors.black },
  doneAmount: { color: Colors.textSecondary },
  actionGroup: { gap: Spacing.sm },
  account: {
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.background,
  },
  accountText: { flexShrink: 1, gap: Spacing.xs },
  sub: { fontSize: FontSize.xs, color: Colors.textSecondary },
  done: { fontSize: FontSize.md, fontWeight: '600', color: Colors.blue },
  undo: {
    fontSize: FontSize.body,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
});
