import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  StyleSheet,
  View,
  type FlatListInstance,
  type ViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MOCK_MESSAGES } from '@/api/chat.mock';
import { AppText } from '@/components/app-text';
import { MessageInput } from '@/components/chat/message-input';
import { MessageItem } from '@/components/chat/message-item';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import type { ChatMessage } from '@/types/chat';

/** 같은 사람이 같은 시각에 보낸 메시지는 한 묶음으로 보여 줍니다. */
function isSameGroup(a: ChatMessage | undefined, b: ChatMessage | undefined) {
  return a?.senderId === b?.senderId && a?.sentAt === b?.sentAt;
}

export default function ChatScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  // TODO: 채팅 API 가 연결되면 임시 값 대신 서버의 메시지를 보여 줍니다.
  const [messages, setMessages] = useState(MOCK_MESSAGES);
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

  const handleSubmit = (text: string) => {
    shouldScrollRef.current = true;
    const sentAt = new Date().toTimeString().slice(0, 5);
    setMessages(current => [
      ...current,
      {
        id: Date.now(),
        type: 'TEXT',
        senderId: 1,
        senderName: '나',
        isMine: true,
        sentAt,
        text,
      },
    ]);
  };

  return (
    <View ref={screenRef} style={styles.screen} onLayout={handleLayout}>
      <SafeAreaView style={styles.screen} edges={['bottom']}>
        <KeyboardAvoidingView
          style={styles.screen}
          behavior="padding"
          keyboardVerticalOffset={topOffset}
        >
          <FlatList
            ref={listRef}
            style={styles.screen}
            contentContainerStyle={styles.messages}
            data={messages}
            keyExtractor={message => String(message.id)}
            renderItem={({ item, index }) => (
              <MessageItem
                tripId={tripId}
                message={item}
                isFirst={!isSameGroup(messages[index - 1], item)}
                isLast={!isSameGroup(item, messages[index + 1])}
              />
            )}
            ListEmptyComponent={
              <AppText style={styles.empty}>첫 메시지를 보내 보세요.</AppText>
            }
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={handleContentSizeChange}
            onLayout={scrollToEnd}
          />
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
  empty: {
    marginTop: Spacing.xl,
    textAlign: 'center',
    fontSize: FontSize.body,
    color: Colors.textSecondary,
  },
  inputArea: { padding: Spacing.md },
});
