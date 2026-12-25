import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { SharedVoteCard } from '@/components/chat/shared-vote-card';
import { ChatBubble } from '@/components/chat-bubble';
import { MemberAvatar } from '@/components/member-avatar';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import type { ChatMessage } from '@/types/chat';

const AVATAR_SIZE = 35;

type MessageItemProps = {
  /** 투표 카드에서 투표 목록으로 갈 때 씁니다. */
  tripId: string;
  /** 보낸 사람이 있는 메시지(TEXT·VOTE)만 받습니다. */
  message: ChatMessage;
  isMine: boolean;
  /** 이어 보낸 묶음의 첫 메시지. 프로필과 이름을 보여 줍니다. */
  isFirst: boolean;
  /** 이어 보낸 묶음의 마지막 메시지. 시각을 보여 줍니다. */
  isLast: boolean;
};

export function MessageItem({
  tripId,
  message,
  isMine,
  isFirst,
  isLast,
}: MessageItemProps) {
  // 서버 시각을 그대로 씁니다. 예: 2026-12-20T12:33:00 → 12:33
  const time = isLast ? (
    <AppText style={styles.time}>{message.created_at.slice(11, 16)}</AppText>
  ) : null;

  return (
    <View style={[styles.row, isFirst ? styles.groupStart : styles.grouped]}>
      {!isMine && (
        <View style={styles.avatarColumn}>
          {isFirst && (
            <MemberAvatar
              memberId={message.member_id ?? 0}
              nickname={message.nickname ?? ''}
              size={AVATAR_SIZE}
            />
          )}
        </View>
      )}
      <View style={[styles.body, isMine && styles.mineBody]}>
        {!isMine && isFirst && (
          <AppText style={styles.name}>{message.nickname}</AppText>
        )}
        <View style={styles.content}>
          {isMine && time}
          {message.message_type === 'VOTE' ? (
            <SharedVoteCard tripId={tripId} voteTitle={message.content} />
          ) : (
            <ChatBubble
              text={message.content}
              isMine={isMine}
              isFollowUp={!isFirst}
              style={styles.bubble}
            />
          )}
          {!isMine && time}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.xs + 2 },
  groupStart: { marginTop: Spacing.md + Spacing.xs },
  grouped: { marginTop: Spacing.xs },
  avatarColumn: { width: AVATAR_SIZE },
  body: { flex: 1, alignItems: 'flex-start' },
  mineBody: { alignItems: 'flex-end' },
  name: { fontSize: FontSize.xs, lineHeight: 22, color: Colors.black },
  // 시각이 함께 들어가도록 말풍선 쪽이 줄어듭니다.
  content: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.xs + 2,
    maxWidth: '90%',
  },
  bubble: { flexShrink: 1, maxWidth: '100%' },
  time: { fontSize: FontSize.xs, lineHeight: 22, color: Colors.textSecondary },
});
