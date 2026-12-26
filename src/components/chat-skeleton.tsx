import { StyleSheet } from 'react-native';

import { LoadingScreen } from '@/components/loading-screen';
import { Skeleton } from '@/components/skeleton';

/** 대화를 처음 불러오는 동안의 자리: 주고받은 말풍선. 채팅과 챗봇이 함께 씁니다. */
export function ChatSkeleton() {
  return (
    <LoadingScreen>
      <Skeleton style={styles.received} />
      <Skeleton style={styles.sent} />
      <Skeleton style={[styles.received, styles.long]} />
      <Skeleton style={styles.sent} />
    </LoadingScreen>
  );
}

const styles = StyleSheet.create({
  received: { width: '60%', height: 40 },
  sent: { alignSelf: 'flex-end', width: '45%', height: 40 },
  long: { width: '75%', height: 84 },
});
