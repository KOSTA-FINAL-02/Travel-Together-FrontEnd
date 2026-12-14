import { useMutation } from '@tanstack/react-query';

import { createLogin, createMember } from '@/api/member';

export function useCreateMember() {
  return useMutation({ mutationFn: createMember });
}

export function useLogin() {
  return useMutation({ mutationFn: createLogin });
}
