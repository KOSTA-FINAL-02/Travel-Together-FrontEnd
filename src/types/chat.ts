type ChatMessageBase = {
  id: number;
  senderId: number;
  senderName: string;
  isMine: boolean;
  /** 화면에 보여 줄 시각. 예: 12:33 */
  sentAt: string;
};

export type TextMessage = ChatMessageBase & {
  type: 'TEXT';
  text: string;
};

/** 채팅에 공유된 투표 */
export type VoteMessage = ChatMessageBase & {
  type: 'VOTE';
  voteTitle: string;
  placeName: string;
  placeCategory: string;
};

export type ChatMessage = TextMessage | VoteMessage;
