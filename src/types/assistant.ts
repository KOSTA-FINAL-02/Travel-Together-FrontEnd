// 요청·응답 필드 이름은 서버 그대로 적습니다.

export type CreateAssistantMessageRequest = {
  /** 1000자까지 */
  content: string;
};

/** AI 비서의 답 */
export type CreateAssistantMessageResponse = {
  content: string;
};

/** 화면에만 있는 대화 한 줄. 서버에는 지난 대화를 조회하는 API 가 없습니다. */
export type AssistantMessage = {
  id: number;
  /** 내가 한 질문이면 true, AI 비서의 답이면 false */
  isMine: boolean;
  content: string;
  /** 화면에 보여 줄 시각. 예: 12:33 */
  sentAt: string;
};
