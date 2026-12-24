import { StyleSheet } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Spacing } from '@/constants/theme';

type SystemMessageProps = {
  text: string;
};

/** 여행 나가기처럼 서버가 남긴 알림. 보낸 사람이 없어 가운데에 글씨만 보여 줍니다. */
export function SystemMessage({ text }: SystemMessageProps) {
  return <AppText style={styles.text}>{text}</AppText>;
}

const styles = StyleSheet.create({
  // 위 여백은 메시지 묶음 사이 간격(MessageItem)과 같습니다.
  text: {
    marginTop: Spacing.md + Spacing.xs,
    fontSize: FontSize.xs,
    lineHeight: 22,
    textAlign: 'center',
    color: Colors.textSecondary,
  },
});
