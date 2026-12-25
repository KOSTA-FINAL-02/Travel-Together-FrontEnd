import { router, Stack } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { User, Users, type LucideIcon } from 'lucide-react-native';
import { Fragment, useEffect, useRef } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { ChatBubble } from '@/components/chat-bubble';
import { FadeInView } from '@/components/fade-in-view';
import { ChatInput } from '@/components/trip/chat-input';
import { ChoiceChip } from '@/components/trip/choice-chip';
import { StepProgress } from '@/components/trip/step-progress';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useCreateTrip } from '@/hooks/use-trip';
import { useTripFormStore } from '@/stores/trip-form-store';
import type { TripCompanion, TripForm } from '@/types/trip';

const COMPANIONS: { value: TripCompanion; icon: LucideIcon }[] = [
  { value: '혼자', icon: User },
  { value: '친구와 함께', icon: Users },
];
/** 여행 일수. 안쪽 배열이 한 줄입니다. */
const DURATION_ROWS = [
  [1, 2],
  [3, 4, 5],
];

/**
 * 질문 순서. 답하면 다음 질문이 나옵니다.
 * 여행 지역은 여기서 받지 않고, 만든 뒤 여행방에서 방장이 정합니다.
 */
const STEPS = [
  { key: 'tripName', question: '여행 이름을 정해 주세요.' },
  { key: 'companion', question: '인원을 선택해 주세요.' },
  { key: 'duration', question: '기간은 얼마나 되나요?' },
] as const;

function formatDuration(days: number) {
  return days === 1 ? '당일치기' : `${days - 1}박 ${days}일`;
}

function formatAnswer(
  key: (typeof STEPS)[number]['key'],
  answers: Partial<TripForm>,
) {
  switch (key) {
    case 'duration':
      return answers.duration ? formatDuration(answers.duration) : '';
    default:
      return answers[key] ?? '';
  }
}

export default function NewTripScreen() {
  const answers = useTripFormStore(state => state.answers);
  const setAnswer = useTripFormStore(state => state.setAnswer);
  const reset = useTripFormStore(state => state.reset);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const headerHeight = useHeaderHeight();
  const { mutate, isPending, error } = useCreateTrip();

  // 화면을 나가면 입력하던 값을 버립니다.
  useEffect(() => reset, [reset]);

  // 키보드가 올라오면 목록이 짧아지므로 마지막 질문이 보이게 내립니다.
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', () => {
      scrollRef.current?.scrollToEnd();
    });
    return () => subscription.remove();
  }, []);

  const nextIndex = STEPS.findIndex(step => answers[step.key] === undefined);
  const isDone = nextIndex === -1;
  const stepKey = isDone ? null : STEPS[nextIndex].key;
  const shownSteps = isDone ? STEPS : STEPS.slice(0, nextIndex + 1);

  const handleCreate = () => {
    const { tripName, duration } = answers;
    if (!tripName || !duration) return;

    // TODO: 인원은 서버에 저장할 항목이 생기면 함께 보냅니다.
    mutate(
      { trip_name: tripName, duration },
      {
        onSuccess: tripId =>
          router.replace({
            pathname: '/trips/[tripId]/created',
            params: { tripId: String(tripId) },
          }),
      },
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <Stack.Screen options={{ title: '새로운 여행 시작하기' }} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior="padding"
        keyboardVerticalOffset={headerHeight}
      >
        <StepProgress
          current={isDone ? STEPS.length : nextIndex + 1}
          total={STEPS.length}
        />

        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.messages}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scrollRef.current?.scrollToEnd()}
          onLayout={() => scrollRef.current?.scrollToEnd()}
        >
          {shownSteps.map(step => {
            // 답을 고르는 질문은 말풍선을 넓혀 고를 답을 안에 함께 보여 줍니다.
            const isChoosing = step.key === stepKey && step.key !== 'tripName';
            return (
              <Fragment key={step.key}>
                <ChatBubble
                  text={step.question}
                  style={isChoosing && styles.choosing}
                >
                  {isChoosing && (
                    <FadeInView isAnimated style={styles.choices}>
                      {step.key === 'companion' ? (
                        <View style={styles.choiceRow}>
                          {COMPANIONS.map(({ value, icon }) => (
                            <ChoiceChip
                              key={value}
                              label={value}
                              icon={icon}
                              onPress={() => setAnswer('companion', value)}
                            />
                          ))}
                        </View>
                      ) : (
                        DURATION_ROWS.map(row => (
                          <View key={row[0]} style={styles.choiceRow}>
                            {row.map(days => (
                              <ChoiceChip
                                key={days}
                                label={formatDuration(days)}
                                onPress={() => setAnswer('duration', days)}
                              />
                            ))}
                          </View>
                        ))
                      )}
                    </FadeInView>
                  )}
                </ChatBubble>
                {answers[step.key] !== undefined && (
                  <ChatBubble text={formatAnswer(step.key, answers)} isMine />
                )}
              </Fragment>
            );
          })}
          {isDone && <ChatBubble text="좋아요! 이제 여행을 만들어 볼까요?" />}
        </ScrollView>

        <View style={styles.answerArea}>
          {stepKey === 'tripName' && (
            <ChatInput
              key="tripName"
              placeholder="여행 이름을 입력해 주세요"
              maxLength={20}
              onSubmit={value => setAnswer('tripName', value)}
            />
          )}

          {isDone && (
            <>
              {error && <AppText style={styles.error}>{error.message}</AppText>}
              <Button
                title={isPending ? '만드는 중…' : '여행 만들기'}
                disabled={isPending}
                onPress={handleCreate}
              />
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  messages: { paddingHorizontal: Spacing.md, gap: Spacing.sm },
  answerArea: { padding: Spacing.md, gap: Spacing.sm },
  choosing: {
    alignSelf: 'stretch',
    maxWidth: '100%',
    paddingBottom: Spacing.md,
  },
  choices: { gap: Spacing.sm, marginTop: Spacing.sm + Spacing.xs },
  choiceRow: { flexDirection: 'row', gap: Spacing.sm },
  error: { fontSize: FontSize.sm, color: Colors.danger },
});
