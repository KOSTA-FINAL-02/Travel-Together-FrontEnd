import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { SettlementItem } from '@/components/expense/settlement-item';
import { sumItems } from '@/components/expense/sum-items';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import type { Settlement } from '@/types/expense';

type SettlementSectionProps = {
  title: string;
  direction: 'SEND' | 'RECEIVE';
  settlements: Settlement[];
  /** 재조회 중이거나 최신 내역을 받지 못해 모든 조작을 막는 상태 */
  isDisabled: boolean;
  isStale: boolean;
  /** 완료·되돌리기 요청이 진행 중인 상대 */
  pendingMemberIds: number[];
  /** 화면에서 카카오페이 송금 완료로 표시한 항목 id 집합 */
  localDoneIds?: ReadonlySet<number>;
  onToggleDone: (memberId: number, completed: boolean) => void;
};

/** 한 방향의 정산 묶음 카드. 그 방향으로 주고받을 상대가 없으면 보이지 않습니다. */
export function SettlementSection({
  title,
  direction,
  settlements,
  isDisabled,
  isStale,
  pendingMemberIds,
  localDoneIds,
  onToggleDone,
}: SettlementSectionProps) {
  const rows = settlements.filter(
    settlement => sumItems(settlement, direction).totalAmount > 0,
  );
  if (rows.length === 0) return null;

  return (
    <View style={styles.card}>
      <AppText accessibilityRole="header" style={styles.title}>
        {title}
      </AppText>
      {rows.map((settlement, index) => (
        <View
          key={settlement.member_id}
          style={[styles.item, index > 0 && styles.divided]}
        >
          <SettlementItem
            settlement={settlement}
            direction={direction}
            isDisabled={
              isDisabled || pendingMemberIds.includes(settlement.member_id)
            }
            isStale={isStale}
            localDoneIds={localDoneIds}
            onToggleDone={completed =>
              onToggleDone(settlement.member_id, completed)
            }
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // 아래 여백은 마지막 줄의 여백이 대신합니다.
  card: {
    padding: Spacing.md,
    paddingBottom: 0,
    borderRadius: Radius.card,
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  title: { fontSize: FontSize.title, fontWeight: '700', color: Colors.black },
  item: { paddingVertical: Spacing.md },
  divided: { borderTopWidth: 1, borderColor: Colors.divider },
});
