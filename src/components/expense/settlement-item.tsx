import * as Clipboard from 'expo-clipboard';
import { Check } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { formatWon } from '@/components/expense/format-won';
import { isAccountMissing } from '@/components/expense/is-account-missing';
import { KakaoPayButton } from '@/components/expense/kakao-pay-button';
import { sumItems } from '@/components/expense/sum-items';
import { MemberAvatar } from '@/components/member-avatar';
import { BANKS } from '@/constants/bank';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import type { Settlement } from '@/types/expense';

/** 복사·되돌리기 안내를 보여 주는 시간 */
const NOTICE_MS = 3000;

type SettlementItemProps = {
  settlement: Settlement;
  direction: 'SEND' | 'RECEIVE';
  isDisabled: boolean;
  /** 최신 내역을 받지 못한 상태. 옛 금액으로 송금하지 않게 계좌를 숨깁니다. */
  isStale: boolean;
  /** 화면에서 카카오페이 송금 완료로 표시한 항목 id 집합 */
  localDoneIds?: ReadonlySet<number>;
  onToggleDone: (completed: boolean) => void;
};

/** 상대 한 명과 한 방향의 정산: 보낼 돈은 카카오페이 버튼과 계좌, 받을 돈은 완료·되돌리기 */
export function SettlementItem({
  settlement,
  direction,
  isDisabled,
  isStale,
  localDoneIds,
  onToggleDone,
}: SettlementItemProps) {
  const { nickname } = settlement;
  const { member_name: name, bank_code: bankCode } = settlement;
  const accountNum = settlement.account_num;
  const [notice, setNotice] = useState<string | null>(null);

  const { openAmount, totalAmount } = sumItems(
    settlement,
    direction,
    localDoneIds,
  );
  const isSend = direction === 'SEND';
  const isDone = openAmount === 0;
  // 이 화면에서 '카카오페이로 보내기'로 완료 처리한 미정산 항목이 있는지 확인합니다.
  const hasLocalDone =
    isSend &&
    localDoneIds !== undefined &&
    settlement.items.some(
      item =>
        item.direction === 'SEND' &&
        item.ended_at === null &&
        localDoneIds.has(item.settlement_id),
    );

  // 다시 눌렀을 때도 안내가 새로 보이도록 잠시 뒤에 지웁니다.
  useEffect(() => {
    if (notice === null) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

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
    setNotice(
      isSuccess ? '계좌번호를 복사했어요.' : '계좌번호를 복사하지 못했어요.',
    );
  };

  return (
    <View style={styles.item}>
      <View style={styles.row}>
        <View style={styles.person}>
          <MemberAvatar
            memberId={settlement.member_id}
            nickname={nickname}
            size={35}
          />
          <AppText style={styles.nickname}>
            {nickname}
            {isSend ? '에게' : '에게서'}
          </AppText>
        </View>
        <AppText style={[styles.amount, isDone && styles.doneAmount]}>
          {formatWon(isDone ? totalAmount : openAmount)}
        </AppText>
      </View>

      {isDone && (
        <View style={styles.row}>
          <View style={styles.doneRow}>
            <Check color={Colors.blue} size={18} />
            <AppText style={styles.done}>
              {isSend ? '보냈어요' : '받았어요'}
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: isDisabled }}
            disabled={isDisabled}
            hitSlop={Spacing.md}
            style={({ pressed }) => (pressed || isDisabled) && styles.dimmed}
            onPress={() => {
              // 서버에서 이미 완료된 보낼 내역은 받은 사람만 되돌릴 수 있습니다.
              // 이 화면에서 카카오페이로 보내기를 눌러 완료한 항목은 되돌릴 수 있습니다.
              if (isSend && !hasLocalDone) {
                setNotice(
                  `돈을 받은 사람만 되돌릴 수 있어요. ${nickname}님에게 요청해 주세요.`,
                );
              } else {
                onToggleDone(false);
              }
            }}
          >
            <AppText style={styles.undo}>되돌리기</AppText>
          </Pressable>
        </View>
      )}
      {isDone && notice !== null && (
        <AppText accessibilityRole="alert" style={styles.sub}>
          {notice}
        </AppText>
      )}
      {!isDone && !isSend && (
        <Button
          title="완료"
          variant="outline"
          size="lg"
          disabled={isDisabled}
          onPress={() => onToggleDone(true)}
        />
      )}
      {!isDone && isSend && (
        <View style={styles.actionGroup}>
          {isStale ? (
            <AppText style={styles.sub}>
              최신 내역을 불러온 뒤 계좌를 볼 수 있어요.
            </AppText>
          ) : isAccountMissing(settlement) || accountNum === null ? (
            <AppText style={styles.sub}>
              상대가 아직 계좌를 등록하지 않았어요.
            </AppText>
          ) : (
            <>
              <KakaoPayButton
                bankCode={bankCode ?? ''}
                accountNum={accountNum}
                amount={openAmount}
                disabled={isDisabled}
              />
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
                {notice !== null && (
                  <AppText accessibilityRole="alert" style={styles.sub}>
                    {notice}
                  </AppText>
                )}
              </View>
            </>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { gap: Spacing.md },
  person: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  nickname: { flexShrink: 1, fontSize: FontSize.md, color: Colors.black },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  amount: { fontSize: FontSize.title, fontWeight: '700', color: Colors.black },
  doneAmount: { color: Colors.textSecondary },
  doneRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  done: { fontSize: FontSize.md, fontWeight: '600', color: Colors.blue },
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
