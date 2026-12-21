import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { RecommendedPlaces } from '@/components/assistant/recommended-places';
import { ChatBubble } from '@/components/chat-bubble';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import type { AssistantMessage as Message } from '@/types/assistant';

const AVATAR = require('@/assets/images/home/member-avatar.png');
const AVATAR_SIZE = 35;

type AssistantMessageProps = {
  message: Message;
  tripId: number;
};

/** 내 질문은 오른쪽, AI 비서의 답은 왼쪽에 프로필과 함께 보여 줍니다. */
export function AssistantMessage({ message, tripId }: AssistantMessageProps) {
  const { isMine, content, sentAt, recommendedPlaces } = message;
  const time = <AppText style={styles.time}>{sentAt}</AppText>;

  return (
    <View style={styles.row}>
      {!isMine && (
        <View style={styles.avatar}>
          <Image source={AVATAR} style={styles.avatarImage} />
        </View>
      )}
      <View style={[styles.body, isMine && styles.mineBody]}>
        {!isMine && <AppText style={styles.name}>챗봇</AppText>}
        <View style={styles.content}>
          {isMine && time}
          <ChatBubble
            text={content}
            isMine={isMine}
            style={[styles.bubble, recommendedPlaces && styles.wideBubble]}
          >
            {recommendedPlaces && (
              <RecommendedPlaces tripId={tripId} places={recommendedPlaces} />
            )}
          </ChatBubble>
          {!isMine && time}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.xs + 2,
    marginTop: Spacing.md + Spacing.xs,
  },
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
  // 장소 목록이 있으면 글이 짧아도 넓게 씁니다.
  wideBubble: { flexGrow: 1 },
  time: { fontSize: FontSize.xs, lineHeight: 22, color: Colors.textSecondary },
});
