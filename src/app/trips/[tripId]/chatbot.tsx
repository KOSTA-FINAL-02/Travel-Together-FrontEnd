import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  StyleSheet,
  View,
  type FlatListInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/api/client';
import { ErrorCode } from '@/api/error-code';
import { AppText } from '@/components/app-text';
import { AssistantMessage } from '@/components/assistant/assistant-message';
import { CoursePlanCard } from '@/components/assistant/course-plan-card';
import { Button } from '@/components/button';
import { ChatSkeleton } from '@/components/chat-skeleton';
import { MessageInput } from '@/components/message-input';
import { ReportSheet } from '@/components/report-sheet';
import { ASSISTANT_TITLE } from '@/constants/assistant';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { clearAssistantCache, useAssistantChat } from '@/hooks/use-assistant';
import { useReadNotificationsOnFocus } from '@/hooks/use-notification';
import { useReportMenu } from '@/hooks/use-report';
import { useTripAccess } from '@/hooks/use-trip';
import { useAuthStore } from '@/stores/auth-store';
import type { AssistantMessage as Message } from '@/types/assistant';

/** 대화 맨 위에 늘 보여 주는 AI 비서의 인사. 화면에만 보이고 대화 기록에는 없어 보낸 시각이 없습니다. */
const GREETING_MESSAGE: Message = {
  id: 'greeting',
  isMine: false,
  content: `안녕하세요, ${ASSISTANT_TITLE}예요.\n원하는 분위기를 말해 주면 날짜에 맞춰 일정을 짜 드려요. 지금 코스 근처에서 갈 만한 곳도 추천할게요.`,
  sentAt: '',
};

/** 오늘 0시(ms) */
function getTodayStart() {
  return new Date().setHours(0, 0, 0, 0);
}

/**
 * 지난날 질문한 적이 있으면 오늘 대화가 시작되는 자리에 다시 온 인사를 하나 넣습니다. (최신순)
 * 저장하지 않고 자리만 계산하므로, 몇 번을 드나들어도 하나만 보입니다.
 */
function addReturnGreeting(
  messages: Message[],
  todayStart: number,
  nickname: string | null,
): Message[] {
  const pastIndex = messages.findIndex(
    message => (message.createdAt ?? todayStart) < todayStart,
  );
  if (pastIndex === -1) return messages;
  // 날씨 추천만 받고 챗봇을 쓴 적이 없으면 다시 온 것이 아닙니다.
  if (!messages.slice(pastIndex).some(message => message.isMine)) {
    return messages;
  }
  const greeting: Message = {
    id: 'return-greeting',
    isMine: false,
    content: `${nickname ? `${nickname}님, ` : ''}오늘은 뭘 도와드릴까요?`,
    sentAt: '',
  };
  return [
    ...messages.slice(0, pastIndex),
    greeting,
    ...messages.slice(pastIndex),
  ];
}

/** 서버가 받는 질문의 최대 길이 */
const MAX_QUESTION_LENGTH = 1000;

/** 신고할 때 서버가 받는 답변의 최대 길이 */
const MAX_REPORT_LENGTH = 5000;

/** 답변을 기다리는 동안 AI 비서가 말하듯 보여 줍니다. */
const PENDING_MESSAGE: Message = {
  id: 'pending',
  isMine: false,
  content: '답변을 작성하고 있어요.',
  sentAt: '',
};

export default function ChatbotScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const queryClient = useQueryClient();
  // 캐시에 남은 대화를 보여주기 전에 지금도 구성원인지 확인합니다.
  const access = useTripAccess(tripId);
  const isRefused =
    access.error instanceof ApiError &&
    (access.error.code === ErrorCode.FORBIDDEN ||
      access.error.code === ErrorCode.TRIP_NOT_FOUND);
  const isChecked = access.isFetchedAfterMount;

  useEffect(() => {
    if (isChecked && isRefused) {
      clearAssistantCache(queryClient, Number(tripId));
    }
  }, [isChecked, isRefused, queryClient, tripId]);

  if (!isChecked) {
    return <ChatSkeleton />;
  }
  if (access.error) {
    return (
      <View style={styles.empty}>
        <AppText style={styles.guide}>{access.error.message}</AppText>
        {!isRefused && (
          <Button
            title="다시 확인"
            variant="outline"
            onPress={() => access.refetch()}
          />
        )}
      </View>
    );
  }
  return <AssistantChat tripId={tripId} />;
}

type AssistantChatProps = {
  tripId: string;
};

/** 구성원 확인을 마친 뒤에만 대화를 불러오고 보여 줍니다. */
function AssistantChat({ tripId }: AssistantChatProps) {
  const headerHeight = useHeaderHeight();
  const listRef = useRef<FlatListInstance>(null);
  const nickname = useAuthStore(state => state.nickname);
  const { reportTarget, openReport, closeReport } = useReportMenu();
  // 화면을 연 날로 고정합니다. 대화하다 자정이 지나도 중간에 인사가 끼어들지 않습니다.
  const [todayStart] = useState(getTodayStart);
  useReadNotificationsOnFocus(Number(tripId), 'WEATHER_RECOMMENDED');
  const {
    messages,
    isLoadingHistory,
    hasHistoryError,
    hasRefreshError,
    isReloadingHistory,
    reloadHistory,
    isPending,
    error,
    ask,
    retry,
    markPlanRegistered,
    markPlanUnconfirmed,
  } = useAssistantChat(Number(tripId));

  // 키보드가 올라오면 최신 메시지가 보이게 맨 아래(뒤집힌 목록의 처음)로 내립니다.
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', () => {
      listRef.current?.scrollToOffset({ offset: 0 });
    });
    return () => subscription.remove();
  }, []);

  const handleSubmit = (content: string) => {
    listRef.current?.scrollToOffset({ offset: 0 });
    ask(content);
  };

  // 뒤집힌 목록의 Header 라서 마지막 메시지 아래에 보입니다.
  const renderStatus = () => {
    if (isPending) {
      return (
        <AssistantMessage
          message={PENDING_MESSAGE}
          tripId={Number(tripId)}
          isPending
        />
      );
    }
    if (error) {
      return (
        <View style={styles.status}>
          <AppText style={styles.guide}>{error.message}</AppText>
          <Button title="다시 시도" variant="outline" onPress={retry} />
        </View>
      );
    }
    return undefined;
  };

  // 기록을 못 불러와도 질문은 할 수 있으므로, 안내만 위에 띄웁니다.
  const renderHistoryError = () =>
    (hasHistoryError || hasRefreshError) && (
      <View style={styles.status}>
        <AppText style={styles.guide}>
          {hasRefreshError
            ? '새 메시지를 불러오지 못했어요.'
            : '지난 대화를 불러오지 못했어요.'}
        </AppText>
        <Button
          title={isReloadingHistory ? '불러오는 중…' : '다시 불러오기'}
          variant="outline"
          disabled={isPending || isReloadingHistory}
          onPress={() => reloadHistory()}
        />
      </View>
    );

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior="padding"
        keyboardVerticalOffset={headerHeight}
      >
        {isLoadingHistory ? (
          <ChatSkeleton />
        ) : (
          <>
            {renderHistoryError()}
            <FlatList
              ref={listRef}
              inverted
              style={styles.screen}
              contentContainerStyle={styles.messages}
              data={addReturnGreeting(messages, todayStart, nickname)}
              keyExtractor={message => String(message.id)}
              renderItem={({ item }) => (
                <View>
                  <AssistantMessage
                    message={item}
                    tripId={Number(tripId)}
                    // 화면에서만 보여 주는 인사(생성 시각 없음)와 내 질문은 신고하지 않습니다.
                    onReport={
                      item.isMine || item.createdAt === undefined
                        ? undefined
                        : () =>
                            openReport({
                              target_type: 'ASSISTANT_MESSAGE',
                              trip_id: Number(tripId),
                              content: item.content.slice(0, MAX_REPORT_LENGTH),
                            })
                    }
                  />
                  {item.coursePlan && (
                    <CoursePlanCard
                      tripId={Number(tripId)}
                      messageId={item.id}
                      plan={item.coursePlan}
                      isRegistered={item.isPlanRegistered ?? false}
                      isUnconfirmed={item.isPlanUnconfirmed ?? false}
                      onRegistered={() => markPlanRegistered(item.id)}
                      onUnconfirmed={() => markPlanUnconfirmed(item.id)}
                    />
                  )}
                </View>
              )}
              ListHeaderComponent={renderStatus()}
              // 뒤집힌 목록의 Footer 라서 첫 메시지 위에 보입니다.
              ListFooterComponent={
                <AssistantMessage
                  message={GREETING_MESSAGE}
                  tripId={Number(tripId)}
                />
              }
              keyboardShouldPersistTaps="handled"
            />
          </>
        )}
        <View style={styles.inputArea}>
          <MessageInput
            placeholder="어떤 여행을 하고 싶으세요?"
            maxLength={MAX_QUESTION_LENGTH}
            onSubmit={handleSubmit}
            isDisabled={isPending || isLoadingHistory}
          />
        </View>
      </KeyboardAvoidingView>
      {reportTarget !== null && (
        <ReportSheet target={reportTarget} onClose={closeReport} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  // 뒤집힌 목록에서는 paddingTop 이 화면 아래쪽 여백이 되고, flex-end 가 위쪽 정렬이 됩니다.
  // 위쪽에 맞춰야 대화가 짧을 때도 인사가 맨 위에 그대로 있습니다.
  messages: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  status: { alignItems: 'center', gap: Spacing.sm, paddingTop: Spacing.md },
  guide: { fontSize: FontSize.body, color: Colors.textSecondary },
  inputArea: { padding: Spacing.md },
});
