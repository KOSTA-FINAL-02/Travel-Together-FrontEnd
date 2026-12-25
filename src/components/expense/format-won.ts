/** 12345 → '12,345' */
export function formatNumber(value: number) {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** 12345 → '12,345원' */
export function formatWon(value: number) {
  return `${formatNumber(value)}원`;
}
