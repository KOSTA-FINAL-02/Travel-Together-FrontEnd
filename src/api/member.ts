import { request } from '@/api/client';
import type {
  CreateMemberRequest,
  CreateMemberResponse,
  LoginKakaoMemberRequest,
  LoginMemberRequest,
  LoginMemberResponse,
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
