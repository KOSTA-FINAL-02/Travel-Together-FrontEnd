import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type ChatBubbleProps = {
  text: string;
  /** 내가 한 답이면 오른쪽에 파란 말풍선으로 보입니다. */
  isMine?: boolean;
};

export function ChatBubble({ text, isMine = false }: ChatBubbleProps) {
  return (
    <View style={[styles.bubble, isMine ? styles.mine : styles.bot]}>
      <AppText style={[styles.text, isMine && styles.mineText]}>{text}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    maxWidth: '85%',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.card,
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
  text: { fontSize: FontSize.title, lineHeight: 22, color: Colors.text },
  mineText: { color: Colors.surface },
});
