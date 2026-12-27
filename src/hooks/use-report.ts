import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert } from 'react-native';

import { createReport } from '@/api/report';
import { useConfirmBlock } from '@/hooks/use-block';
import { useRequireLogin } from '@/hooks/use-login-guard';
import { useAuthStore } from '@/stores/auth-store';
import type { ReportTarget } from '@/types/report';

export function useCreateReport() {
  return useMutation({ mutationFn: createReport });
}

/**
 * 신고 창을 여닫는 상태와, 다른 회원의 글을 신고하거나 그 회원을 차단하는 함수.
 * openMenu 는 버튼을 둘 자리가 없는 채팅에서 신고·차단을 고르는 메뉴를 띄웁니다.
 * reportTarget 이 있으면 화면에서 ReportSheet 를 그립니다.
 */
export function useReportMenu() {
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);
  const runWithLogin = useRequireLogin();
  const confirmBlock = useConfirmBlock();
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  // 로그인이 끊기면 창을 닫습니다. (다시 로그인해도 저절로 열리지 않게)
  if (!isLoggedIn && reportTarget !== null) setReportTarget(null);

  return {
    reportTarget,
    openReport: (target: ReportTarget) =>
      runWithLogin(() => setReportTarget(target)),
    blockAuthor: (author: { memberId: number; nickname: string }) =>
      runWithLogin(() => confirmBlock(author)),
    closeReport: () => setReportTarget(null),
    openMenu: (
      target: ReportTarget,
      author: { memberId: number; nickname: string },
    ) =>
      runWithLogin(() =>
        Alert.alert(`${author.nickname}님의 글`, undefined, [
          { text: '취소', style: 'cancel' },
          { text: '신고하기', onPress: () => setReportTarget(target) },
          {
            text: '이 사용자 차단하기',
            style: 'destructive',
            onPress: () => confirmBlock(author),
          },
        ]),
      ),
  };
}
