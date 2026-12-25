import { ApiError } from '@/api/client';
import { ErrorCode } from '@/api/error-code';

/** 서버 코드로 나눈 참여 실패 안내 */
export function getJoinErrorMessage(error: Error) {
  if (error instanceof ApiError) {
    if (error.code === ErrorCode.INVALID_INVITATION_CODE) {
      return '초대 코드를 다시 확인해 주세요.';
    }
    if (error.code === ErrorCode.ALREADY_JOINED) {
      return '이미 참여 중인 여행이에요.';
    }
    if (error.code === ErrorCode.CANNOT_REJOIN) {
      return '나갔거나 내보내진 여행에는 다시 참여할 수 없어요.';
    }
  }
  return error.message;
}
