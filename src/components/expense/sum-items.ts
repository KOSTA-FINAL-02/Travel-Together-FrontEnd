import type { Settlement, SettlementDirection } from '@/types/expense';

/**
 * 상대 한 명과의 내역을 상계하지 않고 방향별로 더합니다.
 * 받을 돈과 보낼 돈은 따로 완료되므로 남은 금액과 전체 금액을 함께 돌려줍니다.
 */
export function sumItems(
  settlement: Settlement,
  direction: SettlementDirection,
) {
  let openAmount = 0;
  let totalAmount = 0;
  for (const item of settlement.items) {
    if (item.direction !== direction) continue;
    totalAmount += item.amount;
    if (item.ended_at === null) openAmount += item.amount;
  }
  return { openAmount, totalAmount };
}
