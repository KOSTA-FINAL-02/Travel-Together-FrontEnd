import { request } from '@/api/client';
import type {
  CreateBlockRequest,
  CreateMemberRequest,
  CreateMemberResponse,
  GetBlocksResponse,
  GetMemberResponse,
  LoginAppleMemberRequest,
  LoginKakaoMemberRequest,
  LoginMemberRequest,
  LoginMemberResponse,
  LogoutMemberRequest,
  ReissueTokenResponse,
  UpdateMemberPasswordRequest,
  UpdateMemberRequest,
} from '@/types/member';

export function createMember(body: CreateMemberRequest) {
  return request<CreateMemberResponse>('/members/sign-up', {
    method: 'POST',
    body,
  });
}

export function createLogin(body: LoginMemberRequest) {
  return request<LoginMemberResponse>('/members/login', {
    method: 'POST',
    body,
  });
}

/** 처음 온 카카오 회원이면 서버가 가입까지 처리합니다. */
export function createKakaoLogin(body: LoginKakaoMemberRequest) {
  return request<LoginMemberResponse>('/members/login/kakao', {
    method: 'POST',
    body,
  });
}

/** 처음 온 Apple 회원이면 서버가 가입까지 처리합니다. */
export function createAppleLogin(body: LoginAppleMemberRequest) {
  return request<LoginMemberResponse>('/members/login/apple', {
    method: 'POST',
    body,
  });
}

/** 서버의 리프레시 토큰을 지웁니다. 액세스 토큰이 없어도 부를 수 있습니다. */
export function createLogout(body: LogoutMemberRequest) {
  return request<null>('/members/logout', { method: 'POST', body });
}

export function getMember(signal?: AbortSignal) {
  return request<GetMemberResponse>('/members/me', { signal });
}

export function updateMember(body: UpdateMemberRequest) {
  return request<number>('/members/me', { method: 'PATCH', body });
}

/** 정산 계좌(이름·은행·계좌번호)를 지웁니다. */
export function deleteMemberAccount() {
  return request<null>('/members/me/account', { method: 'DELETE' });
}

/** 회원 탈퇴. 서버가 개인정보와 리프레시 토큰을 지웁니다. */
export function deleteMember() {
  return request<null>('/members/me', { method: 'DELETE' });
}

/** 모든 기기의 리프레시 토큰이 무효가 되므로, 응답의 새 토큰으로 바꿔야 합니다. */
export function updateMemberPassword(body: UpdateMemberPasswordRequest) {
  return request<ReissueTokenResponse>('/members/me/password', {
    method: 'PATCH',
    body,
  });
}

export function getBlocks(signal?: AbortSignal) {
  return request<GetBlocksResponse>('/members/me/blocks', { signal });
}

/** 이미 차단한 회원이어도 성공합니다. */
export function createBlock(body: CreateBlockRequest) {
  return request<null>('/members/me/blocks', { method: 'POST', body });
}

/** 차단하지 않은 회원이어도 성공합니다. */
export function deleteBlock(memberId: number) {
  return request<null>(`/members/me/blocks/${memberId}`, { method: 'DELETE' });
}
