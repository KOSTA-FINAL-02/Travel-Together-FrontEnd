/** 백엔드 ErrorCode 와 맞춘 서버 에러 코드. 값이 바뀌면 백엔드와 함께 고칩니다. */
export const ErrorCode = {
  LOGIN_FAILED: 40100,
  /** 토큰이 없거나 만료·변조됨 */
  UNAUTHORIZED: 40101,
  DUPLICATE_EMAIL: 40901,
} as const;
