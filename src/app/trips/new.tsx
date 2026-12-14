import { router, Stack } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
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
import { ChatBubble } from '@/components/trip/chat-bubble';
import { ChatInput } from '@/components/trip/chat-input';
import { ChoiceChip } from '@/components/trip/choice-chip';
import { RegionPicker } from '@/components/trip/region-picker';
import { StepProgress } from '@/components/trip/step-progress';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useCreateTrip } from '@/hooks/use-trip';
import { useTripFormStore } from '@/stores/trip-form-store';
import type { TripCompanion, TripForm } from '@/types/trip';

const COMPANIONS: TripCompanion[] = ['혼자', '친구와 함께'];
const DURATIONS = [1, 2, 3, 4, 5];

/** 질문 순서. 답하면 다음 질문이 나옵니다. */
const STEPS = [
  { key: 'tripName', question: '여행 이름을 정해 주세요.' },
  { key: 'companion', question: '인원을 선택해 주세요.' },
  { key: 'duration', question: '기간은 얼마나 되나요?' },
  { key: 'destination', question: '여행지는 어디인가요?' },
  { key: 'budget', question: '1인 예산은 얼마인가요? (만원)' },
] as const;

function formatDuration(days: number) {
  return days === 1 ? '당일치기' : `${days - 1}박 ${days}일`;
}

function formatAnswer(key: keyof TripForm, answers: Partial<TripForm>) {
  switch (key) {
    case 'duration':
      return answers.duration ? formatDuration(answers.duration) : '';
    case 'destination': {
      const { groupName, regionName } = answers.destination ?? {};
      // 세종처럼 두 이름이 같으면 한 번만 보여 줍니다.
      return [...new Set([groupName, regionName])].filter(Boolean).join(' ');
    }
    case 'budget':
      return answers.budget ? `${answers.budget}만원` : '나중에 정할게요';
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

  const handleBudget = (value: string) => {
    const budget = Number(value.replaceAll(',', ''));
    if (Number.isInteger(budget) && budget > 0) setAnswer('budget', budget);
  };

  const handleCreate = () => {
    const { tripName, duration, destination } = answers;
    if (!tripName || !duration || !destination) return;

    // TODO: 인원과 예산은 서버에 저장할 항목이 생기면 함께 보냅니다.
    mutate(
      {
        trip_name: tripName,
        duration,
        region_id: destination.regionId,
      },
      {
        onSuccess: trip =>
          router.replace({
            pathname: '/trips/[tripId]/created',
            params: { tripId: String(trip.trip_id) },
          }),
      },
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <Stack.Screen options={{ title: '새 여행 만들기' }} />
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
          {shownSteps.map(step => (
            <Fragment key={step.key}>
              <ChatBubble text={step.question} />
              {answers[step.key] !== undefined && (
                <ChatBubble text={formatAnswer(step.key, answers)} isMine />
              )}
            </Fragment>
          ))}
          {isDone && <ChatBubble text="좋아요! 이제 모임을 만들어 볼까요?" />}
        </ScrollView>

        <View style={styles.answerArea}>
          {stepKey === 'tripName' && (
            <ChatInput
              key="tripName"
              placeholder="예: 제주도 여행"
              maxLength={20}
              onSubmit={value => setAnswer('tripName', value)}
            />
          )}

          {stepKey === 'companion' && (
            <View style={styles.chips}>
              {COMPANIONS.map(companion => (
                <ChoiceChip
                  key={companion}
                  label={companion}
                  onPress={() => setAnswer('companion', companion)}
                />
              ))}
            </View>
          )}

          {stepKey === 'duration' && (
            <View style={styles.chips}>
              {DURATIONS.map(days => (
                <ChoiceChip
                  key={days}
                  label={formatDuration(days)}
                  onPress={() => setAnswer('duration', days)}
                />
              ))}
            </View>
          )}

          {stepKey === 'destination' && (
            <RegionPicker
              onSelect={destination => setAnswer('destination', destination)}
            />
          )}

          {stepKey === 'budget' && (
            <>
              <View style={styles.chips}>
                <ChoiceChip
                  label="나중에 정할게요"
                  onPress={() => setAnswer('budget', null)}
                />
              </View>
              <ChatInput
                key="budget"
                placeholder="예: 30"
                keyboardType="number-pad"
                maxLength={5}
                onSubmit={handleBudget}
              />
            </>
          )}

          {isDone && (
            <>
              {error && <AppText style={styles.error}>{error.message}</AppText>}
              <Button
                title={isPending ? '만드는 중...' : '모임 만들기'}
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
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  error: { fontSize: FontSize.sm, color: Colors.danger },
});
