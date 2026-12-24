/** 은행 코드나 계좌번호 중 하나라도 비어 있으면 계좌 미등록으로 봅니다. */
export function isAccountMissing(member: {
  bank_code: string | null;
  account_num: string | null;
}) {
  return !member.bank_code?.trim() || !member.account_num?.trim();
}
