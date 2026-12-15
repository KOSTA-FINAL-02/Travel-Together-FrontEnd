import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { SharedVoteCard } from '@/components/chat/shared-vote-card';
import { ChatBubble } from '@/components/chat-bubble';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import type { ChatMessage } from '@/types/chat';

const AVATAR = require('@/assets/images/home/member-avatar.png');
const AVATAR_SIZE = 35;

type MessageItemProps = {
  tripId: string;
  message: ChatMessage;
  /** 이어 보낸 묶음의 첫 메시지. 프로필과 이름을 보여 줍니다. */
  isFirst: boolean;
  /** 이어 보낸 묶음의 마지막 메시지. 시각을 보여 줍니다. */
  isLast: boolean;
};

export function MessageItem({
  tripId,
  message,
  isFirst,
  isLast,
}: MessageItemProps) {
  const { isMine } = message;
  const time = isLast ? (
    <AppText style={styles.time}>{message.sentAt}</AppText>
  ) : null;

  return (
    <View style={[styles.row, isFirst ? styles.groupStart : styles.grouped]}>
      {!isMine && (
        <View style={styles.avatarColumn}>
          {isFirst && (
            <View style={styles.avatar}>
              <Image source={AVATAR} style={styles.avatarImage} />
            </View>
          )}
        </View>
      )}
      <View style={[styles.body, isMine && styles.mineBody]}>
        {!isMine && isFirst && (
          <AppText style={styles.name}>{message.senderName}</AppText>
        )}
        <View style={styles.content}>
          {isMine && time}
          {message.type === 'TEXT' ? (
            <ChatBubble
              text={message.text}
              isMine={isMine}
              isFollowUp={!isFirst}
              style={styles.bubble}
            />
          ) : (
            <SharedVoteCard
              tripId={tripId}
              voteTitle={message.voteTitle}
              placeName={message.placeName}
              placeCategory={message.placeCategory}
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
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: Radius.pill,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
  },
  avatarImage: { width: AVATAR_SIZE, height: AVATAR_SIZE },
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
