import { request } from '@/api/client';
import type {
  CreateMemberRequest,
  CreateMemberResponse,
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
