import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  StyleSheet,
  View,
  type FlatListInstance,
  type ViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { MessageInput } from '@/components/chat/message-input';
import { MessageItem } from '@/components/chat/message-item';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useMessages } from '@/hooks/use-chat';
import { useAuthStore } from '@/stores/auth-store';
import type { ChatMessage } from '@/types/chat';

/** 같은 사람이 같은 분(分)에 보낸 메시지는 한 묶음으로 보여 줍니다. */
function isSameGroup(a: ChatMessage | undefined, b: ChatMessage | undefined) {
  return (
    a?.member_id === b?.member_id &&
    a?.created_at.slice(0, 16) === b?.created_at.slice(0, 16)
  );
}

export default function ChatScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const memberId = useAuthStore(state => state.memberId);
  const {
    data,
    isPending,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  } = useMessages(Number(tripId));
  // SYSTEM 메시지는 보여 줄 모양이 정해지기 전까지 건너뜁니다.
  const messages = (data ?? []).filter(
    message => message.message_type === 'TEXT',
  );
  const listRef = useRef<FlatListInstance>(null);
  const screenRef = useRef<ViewInstance>(null);
  // 처음 들어왔을 때와 내가 보냈을 때만 맨 아래로 내립니다.
  // 남이 보낸 메시지에는 읽던 위치를 그대로 둡니다.
  const shouldScrollRef = useRef(true);
  // 화면 위의 헤더와 상단 탭 높이. 키보드를 피할 때 그만큼 더 올립니다.
  const [topOffset, setTopOffset] = useState(0);

  const handleLayout = () => {
    screenRef.current?.measureInWindow((_x, y) => setTopOffset(y));
  };

  const scrollToEnd = () => listRef.current?.scrollToEnd({ animated: false });

  // 키보드가 올라오면 목록이 짧아지므로 마지막 메시지가 보이게 내립니다.
  // onLayout 시점에는 아직 줄어드는 중이라, 다 올라온 뒤에 한 번 더 내립니다.
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', () => {
      listRef.current?.scrollToEnd();
    });
    return () => subscription.remove();
  }, []);

  const handleContentSizeChange = () => {
    if (!shouldScrollRef.current) return;
    shouldScrollRef.current = false;
    scrollToEnd();
  };

  // 맨 위에 닿으면 더 오래된 메시지를 불러옵니다.
  // 처음 맨 아래로 내리기 전에는 목록이 맨 위에서 시작하므로 부르지 않습니다.
  const handleStartReached = () => {
    if (shouldScrollRef.current || !hasNextPage || isFetchingNextPage) return;
    void fetchNextPage();
  };

  // TODO: 실시간 보내기(#44)에서 STOMP 로 보냅니다. 그 전에는 아무 일도 하지 않습니다.
  const handleSubmit = () => {};

  const renderListHeader = () => {
    if (isFetchingNextPage) {
      return <ActivityIndicator style={styles.header} color={Colors.main} />;
    }
    if (isFetchNextPageError) {
      return (
        <View style={styles.header}>
          <AppText style={styles.message}>
            이전 메시지를 불러오지 못했어요.
          </AppText>
          <Button
            title="다시 시도"
            variant="outline"
            onPress={() => void fetchNextPage()}
          />
        </View>
      );
    }
    return undefined;
  };

  // 처음 불러오기에 실패해 보여 줄 메시지가 없을 때만 에러 화면을 띄웁니다.
  const renderMessages = () => {
    if (isPending) {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={Colors.main} />
        </View>
      );
    }
    if (data === undefined) {
      return (
        <View style={styles.center}>
          <AppText style={styles.message}>메시지를 불러오지 못했어요.</AppText>
          <Button title="다시 시도" onPress={() => void refetch()} />
        </View>
      );
    }
    return (
      <FlatList
        ref={listRef}
        style={styles.screen}
        contentContainerStyle={styles.messages}
        data={messages}
        keyExtractor={message => String(message.message_id)}
        renderItem={({ item, index }) => (
          <MessageItem
            message={item}
            isMine={item.member_id === memberId}
            isFirst={!isSameGroup(messages[index - 1], item)}
            isLast={!isSameGroup(item, messages[index + 1])}
          />
        )}
        ListHeaderComponent={renderListHeader()}
        ListEmptyComponent={
          <AppText style={styles.empty}>첫 메시지를 보내 보세요.</AppText>
        }
        keyboardShouldPersistTaps="handled"
        // 위에 이전 메시지가 붙어도 읽던 위치를 그대로 둡니다.
        maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
        onStartReached={handleStartReached}
        onContentSizeChange={handleContentSizeChange}
        onLayout={scrollToEnd}
      />
    );
  };

  return (
    <View ref={screenRef} style={styles.screen} onLayout={handleLayout}>
      <SafeAreaView style={styles.screen} edges={['bottom']}>
        <KeyboardAvoidingView
          style={styles.screen}
          behavior="padding"
          keyboardVerticalOffset={topOffset}
        >
          {renderMessages()}
          <View style={styles.inputArea}>
            <MessageInput onSubmit={handleSubmit} />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  messages: { paddingHorizontal: Spacing.md, paddingBottom: Spacing.md },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  header: { alignItems: 'center', gap: Spacing.sm, paddingTop: Spacing.md },
  message: { fontSize: FontSize.body, color: Colors.textSecondary },
  empty: {
    marginTop: Spacing.xl,
    textAlign: 'center',
    fontSize: FontSize.body,
    color: Colors.textSecondary,
  },
  inputArea: { padding: Spacing.md },
});
