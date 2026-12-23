import type { Settlement, SettlementDirection } from '@/types/expense';

/**
 * 상대 한 명과의 내역을 상계하지 않고 방향별로 더합니다.
 * 백엔드의 순액과 같은 기준: 미완료면 남은 항목만, 모두 완료면 전체 항목.
 */
export function sumItems(
  settlement: Settlement,
  direction: SettlementDirection,
) {
  return settlement.items
    .filter(
      item =>
        (settlement.completed || item.ended_at === null) &&
        item.direction === direction,
    )
    .reduce((sum, item) => sum + item.amount, 0);
}
