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
import { BlocksErrorNotice } from '@/components/blocks-error-notice';
import { Button } from '@/components/button';
import { ChatSkeleton } from '@/components/chat-skeleton';
import { MessageInput } from '@/components/message-input';
import { MessageItem } from '@/components/chat/message-item';
import { SystemMessage } from '@/components/chat/system-message';
import { ReportSheet } from '@/components/report-sheet';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useBlockedMembers } from '@/hooks/use-block';
import {
  useMessages,
  useMessageSubscription,
  useSendMessage,
} from '@/hooks/use-chat';
import { useReportMenu } from '@/hooks/use-report';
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
  useMessageSubscription(Number(tripId));
  const sendMessage = useSendMessage(Number(tripId));
  // 최신 것부터 오래된 순입니다. 목록을 뒤집어(inverted) 그려서 최신 메시지가 맨 아래에 옵니다.
  // 차단한 회원의 메시지는 숨깁니다. (실시간 메시지는 모두에게 같이 오므로 앱에서 거릅니다)
  const {
    isLoading: isLoadingBlocks,
    hasError: hasBlocksError,
    refetch: refetchBlocks,
    isBlocked,
  } = useBlockedMembers();
  const messages = (data ?? []).filter(
    message => !isBlocked(message.member_id),
  );
  const { reportTarget, closeReport, openMenu } = useReportMenu();
  const listRef = useRef<FlatListInstance>(null);
  const screenRef = useRef<ViewInstance>(null);
  // 화면 위의 헤더와 상단 탭 높이. 키보드를 피할 때 그만큼 더 올립니다.
  const [topOffset, setTopOffset] = useState(0);

  const handleLayout = () => {
    screenRef.current?.measureInWindow((_x, y) => setTopOffset(y));
  };

  // 키보드가 올라오면 최신 메시지가 보이게 맨 아래(뒤집힌 목록의 처음)로 내립니다.
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', () => {
      listRef.current?.scrollToOffset({ offset: 0 });
    });
    return () => subscription.remove();
  }, []);

  // 받은 메시지가 모두 숨겨졌으면 스크롤할 목록이 없으므로 더 오래된 메시지를 이어서 불러옵니다.
  const isSkippingHidden =
    messages.length === 0 && hasNextPage && !isFetchNextPageError;
  useEffect(() => {
    if (isSkippingHidden && !isFetchingNextPage) void fetchNextPage();
  }, [isSkippingHidden, isFetchingNextPage, fetchNextPage]);

  // 화면 위쪽 끝(뒤집힌 목록의 끝)에 다가가면 더 오래된 메시지를 불러옵니다.
  const handleEndReached = () => {
    if (!hasNextPage || isFetchingNextPage) return;
    void fetchNextPage();
  };

  // 보낸 메시지는 구독으로 돌아와 맨 아래에 붙으므로, 보냈으면 맨 아래로 내립니다.
  const handleSubmit = (text: string) => {
    const isSent = sendMessage(text);
    if (isSent) listRef.current?.scrollToOffset({ offset: 0 });
    return isSent;
  };

  // 뒤집힌 목록의 Footer 라서 화면 위쪽에 보입니다.
  const renderLoadMore = () => {
    if (isFetchingNextPage) {
      return <ActivityIndicator style={styles.loadMore} color={Colors.main} />;
    }
    if (isFetchNextPageError) {
      return (
        <View style={styles.loadMore}>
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
    if (isPending || isLoadingBlocks || isSkippingHidden) {
      return <ChatSkeleton />;
    }
    if (data === undefined) {
      return (
        <View style={styles.center}>
          <AppText style={styles.message}>메시지를 불러오지 못했어요.</AppText>
          <Button title="다시 시도" onPress={() => void refetch()} />
        </View>
      );
    }
    // 뒤집힌 목록 안에 두면 맨 아래에 붙으므로 목록 밖에서 가운데에 보여 줍니다.
    if (messages.length === 0) {
      return (
        <View style={styles.center}>
          {isFetchNextPageError ? (
            renderLoadMore()
          ) : (
            <AppText style={styles.message}>첫 메시지를 보내 보세요.</AppText>
          )}
        </View>
      );
    }
    return (
      <FlatList
        ref={listRef}
        inverted
        style={styles.screen}
        contentContainerStyle={styles.messages}
        data={messages}
        keyExtractor={message => String(message.message_id)}
        // 최신 순이라 바로 앞(index - 1)이 더 나중 메시지, 바로 뒤(index + 1)가 더 이전 메시지입니다.
        renderItem={({ item, index }) =>
          item.message_type === 'SYSTEM' ? (
            <SystemMessage text={item.content} />
          ) : (
            <MessageItem
              tripId={tripId}
              message={item}
              isMine={item.member_id === memberId}
              isFirst={!isSameGroup(messages[index + 1], item)}
              isLast={!isSameGroup(item, messages[index - 1])}
              onLongPress={() =>
                openMenu(
                  { target_type: 'MESSAGE', target_id: item.message_id },
                  {
                    memberId: item.member_id ?? 0,
                    nickname: item.nickname ?? '',
                  },
                )
              }
            />
          )
        }
        ListFooterComponent={renderLoadMore()}
        keyboardShouldPersistTaps="handled"
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.5}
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
          {hasBlocksError && messages.length > 0 && (
            <View style={styles.notice}>
              <BlocksErrorNotice onRetry={() => void refetchBlocks()} />
            </View>
          )}
          {renderMessages()}
          <View style={styles.inputArea}>
            <MessageInput
              placeholder="메시지를 입력해 주세요"
              onSubmit={handleSubmit}
            />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
      {reportTarget !== null && (
        <ReportSheet target={reportTarget} onClose={closeReport} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  // 뒤집힌 목록에서는 paddingTop 이 화면 아래쪽 여백이 됩니다.
  messages: { paddingHorizontal: Spacing.md, paddingTop: Spacing.md },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  loadMore: { alignItems: 'center', gap: Spacing.sm, paddingTop: Spacing.md },
  message: { fontSize: FontSize.body, color: Colors.textSecondary },
  notice: { paddingHorizontal: Spacing.md, paddingTop: Spacing.md },
  inputArea: { padding: Spacing.md },
});
