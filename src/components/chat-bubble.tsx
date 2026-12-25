import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type ChatBubbleProps = {
  text: string;
  /** 내가 한 답이면 오른쪽에 파란 말풍선으로 보입니다. */
  isMine?: boolean;
  /** 같은 사람이 이어 보낸 말풍선은 뾰족한 모서리 없이 둥글게 보입니다. */
  isFollowUp?: boolean;
  style?: StyleProp<ViewStyle>;
  /** 글 아래 말풍선 안에 함께 보여 줄 내용 */
  children?: ReactNode;
};

export function ChatBubble({
  text,
  isMine = false,
  isFollowUp = false,
  style,
  children,
}: ChatBubbleProps) {
  return (
    <View
      style={[
        styles.bubble,
        isMine ? styles.mine : styles.bot,
        isFollowUp && styles.followUp,
        style,
      ]}
    >
      <AppText style={[styles.text, isMine && styles.mineText]}>{text}</AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    maxWidth: '85%',
    paddingHorizontal: Spacing.sm + Spacing.xs,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.card,
    borderCurve: 'continuous',
  },
  bot: {
    alignSelf: 'flex-start',
    borderTopLeftRadius: Radius.xs,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    backgroundColor: Colors.surface,
  },
  mine: {
    alignSelf: 'flex-end',
    borderTopRightRadius: Radius.xs,
    backgroundColor: Colors.main,
  },
  followUp: {
    borderTopLeftRadius: Radius.card,
    borderTopRightRadius: Radius.card,
  },
  text: { fontSize: FontSize.title, lineHeight: 22, color: Colors.text },
  mineText: { color: Colors.surface },
});
