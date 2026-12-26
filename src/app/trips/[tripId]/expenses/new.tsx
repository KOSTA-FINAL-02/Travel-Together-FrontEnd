import { router, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/api/client';
import { ErrorCode } from '@/api/error-code';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { AccountNoticeModal } from '@/components/expense/account-notice-modal';
import { AmountInput } from '@/components/expense/amount-input';
import { DayChips, type DayChipOption } from '@/components/expense/day-chips';
import { ExpenseDatePicker } from '@/components/expense/expense-date-picker';
import { ExpenseSkeleton } from '@/components/expense/expense-skeleton';
import { InvalidTripNotice } from '@/components/expense/invalid-trip-notice';
import { isAccountMissing } from '@/components/expense/is-account-missing';
import { ShareRow } from '@/components/expense/share-row';
import { toDateKey } from '@/components/expense/to-date-key';
import { TripAccessRefusedNotice } from '@/components/expense/trip-access-refused-notice';
import { Input } from '@/components/input';
import { PressableScale } from '@/components/pressable-scale';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { isCoursePlaceNotFound, useCourses } from '@/hooks/use-course';
import { useCreateExpense } from '@/hooks/use-expense';
import { useMember } from '@/hooks/use-member';
import { useRevealFocusedInput } from '@/hooks/use-reveal-focused-input';
import {
  isTripAccessRefused,
  isTripNotFound,
  useTripAccess,
} from '@/hooks/use-trip';
import type { CreateExpenseRequest } from '@/types/expense';

const ETC_KEY = 'ETC';
const MAX_TITLE_LENGTH = 100;
/** 불러오는 동안 첫 입력 카드(어디서 썼나요?) 자리의 높이 */
const LOADING_CARD_HEIGHT = 224;

type PlaceMode = 'PLACE' | 'FREE';

export default function NewExpenseScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const id = Number(tripId);

  if (!Number.isInteger(id) || id <= 0) return <InvalidTripNotice />;

  return <NewExpenseForm tripId={tripId} />;
}

type NewExpenseFormProps = {
  tripId: string;
};

/** 주소의 여행 id 를 확인한 뒤에만 일정·구성원을 불러오고 폼을 보여 줍니다. */
function NewExpenseForm({ tripId }: NewExpenseFormProps) {
  const id = Number(tripId);
  // 바뀐 일차 날짜로 등록할 수 있게, 화면에 들어올 때 일정도 다시 받습니다.
  const coursesQuery = useCourses(id, { refetchOnMount: 'always' });
  // 나간 사람을 분담자로 보내지 않게, 화면에 들어올 때 구성원을 다시 받습니다.
  const tripQuery = useTripAccess(tripId);
  const courses = coursesQuery.data;
  const members = tripQuery.data?.trip_members;
  // 이번에 들어온 뒤 일정·구성원을 받는 데 성공했는지. isFetchedAfterMount 는 실패해도 true 가 됩니다.
  const [mountedAt] = useState(() => Date.now());
  const hasFreshCourses = coursesQuery.dataUpdatedAt >= mountedAt;
  const hasFreshMembers = tripQuery.dataUpdatedAt >= mountedAt;
  const createExpense = useCreateExpense(id);
  const { data: member } = useMember();
  const needsAccount = member !== undefined && isAccountMissing(member);
  const [isNoticeDismissed, setIsNoticeDismissed] = useState(false);
  const headerHeight = useHeaderHeight();
  const { scrollProps, contentRef, handleFocus } = useRevealFocusedInput();
  // 버튼이 비활성화되기 전의 연타와, 성공한 뒤 화면이 닫히는 동안의 누름을 막습니다.
  const isSubmitLockedRef = useRef(false);

  const [chosenKey, setChosenKey] = useState<string | null>(null);
  const [chosenMode, setChosenMode] = useState<PlaceMode>('PLACE');
  const [coursePlaceId, setCoursePlaceId] = useState<number | null>(null);
  // 기타 지출의 날짜. 웹에서 입력을 비우면 null 이 되어 유효한 날짜를 고를 때까지 등록을 막습니다.
  const [etcDate, setEtcDate] = useState<Date | null>(() => new Date());
  const [freePlaceName, setFreePlaceName] = useState('');
  const [total, setTotal] = useState(0);
  const [excludedIds, setExcludedIds] = useState<number[]>([]);
  // 직접 고친 사람별 금액. 비어 있으면 똑같이 나눈 값입니다.
  const [customShares, setCustomShares] = useState<Record<number, number>>({});
  // 마지막 등록 실패. 어떤 입력을 고치면 requestKey 가 달라져 저절로 사라집니다.
  // requestKey 가 null 이면 다시 받은 값 때문에 요청이 바뀌므로, 다음 등록까지 남깁니다.
  const [failure, setFailure] = useState<{
    requestKey: string | null;
    message: string;
  } | null>(null);

  // 나갔거나 강퇴됨(40300), 삭제됨(40403)은 다시 시도해도 같으므로 접근 거절 안내를 보여 줍니다.
  // 지출 등록의 40300 은 구성원이 아니라는 뜻뿐이라 등록 응답도 함께 봅니다.
  const accessErrors = [
    coursesQuery.error,
    tripQuery.error,
    createExpense.error,
  ];
  if (accessErrors.some(isTripAccessRefused)) {
    return (
      <TripAccessRefusedNotice
        tripId={tripId}
        isDeleted={accessErrors.some(isTripNotFound)}
      />
    );
  }

  // 일정·멤버를 받기 전에는 폼을 열지 않습니다. (기본 일차가 중간에 바뀌는 것을 막습니다.)
  // 일정·구성원은 캐시에 있어도 이번에 다시 받는 데 성공할 때까지 기다려,
  // 이전 일차 날짜나 나간 사람이 등록에 들어가지 않게 합니다.
  // 이미 받은 뒤의 재조회 실패는 data 가 남아 있어 폼과 입력값이 그대로 유지됩니다.
  if (
    courses === undefined ||
    !hasFreshCourses ||
    members === undefined ||
    !hasFreshMembers
  ) {
    // 다시 받는 중에는 앞선 실패를 보여 주지 않고 기다립니다.
    const isCoursesFailed =
      !hasFreshCourses && coursesQuery.isError && !coursesQuery.isFetching;
    const isTripFailed =
      !hasFreshMembers && tripQuery.isError && !tripQuery.isFetching;

    if (!isCoursesFailed && !isTripFailed) {
      return <ExpenseSkeleton summaryHeight={LOADING_CARD_HEIGHT} hasChips />;
    }

    return (
      <View style={styles.center}>
        <AppText style={styles.empty}>
          {isCoursesFailed
            ? '일정을 불러오지 못했어요.'
            : '정산할 멤버를 불러오지 못했어요.'}
        </AppText>
        <Button
          title="다시 시도"
          variant="secondary"
          onPress={() => {
            if (isCoursesFailed) coursesQuery.refetch();
            if (isTripFailed) tripQuery.refetch();
          }}
        />
      </View>
    );
  }

  const options: DayChipOption[] = [
    ...courses.map(course => ({
      key: String(course.day),
      label: `${course.day}일차`,
      subLabel: course.date?.slice(5).replace('-', '.'),
    })),
    { key: ETC_KEY, label: '기타' },
  ];
  // 아직 고르지 않았으면 첫 일차가 선택된 것으로 봅니다.
  // 일정이 줄어 고른 일차가 없어졌을 때도 첫 칩으로 돌아갑니다.
  const selectedKey =
    options.find(option => option.key === chosenKey)?.key ?? options[0].key;
  const day = selectedKey === ETC_KEY ? null : Number(selectedKey);
  // 기타 지출은 장소 없이 기록합니다.
  const mode: PlaceMode = day === null ? 'FREE' : chosenMode;
  const course = courses.find(item => item.day === day);
  const places = course?.places ?? [];
  // 일차의 날짜가 null 이면 여행 날짜를 정하기 전이라 그 일차에는 등록할 수 없습니다.
  // 일정을 다시 받는 중이거나 실패한 경우에는 이전 course.date 로 등록하지 않습니다.
  const isCourseDateReady =
    hasFreshCourses && !coursesQuery.isFetching && !coursesQuery.isError;
  const date =
    day === null
      ? etcDate === null
        ? null
        : toDateKey(etcDate)
      : isCourseDateReady
        ? (course?.date ?? null)
        : null;

  const checkedMembers = members.filter(
    member => !excludedIds.includes(member.member_id),
  );
  // 직접 고친 사람의 금액은 고정하고, 나머지 금액을 남은 사람들이 똑같이 나눕니다.
  // 그래서 한 명을 고쳐도 합계는 지출 금액과 같게 유지됩니다.
  const fixedMembers = checkedMembers.filter(
    member => customShares[member.member_id] !== undefined,
  );
  const freeMembers = checkedMembers.filter(
    member => customShares[member.member_id] === undefined,
  );
  const fixedTotal = fixedMembers.reduce(
    (sum, member) => sum + customShares[member.member_id],
    0,
  );
  const restTotal = Math.max(total - fixedTotal, 0);
  const equalShare = Math.floor(restTotal / Math.max(freeMembers.length, 1));
  // 나누고 남은 돈은 맨 위 사람이 냅니다.
  const remainder = restTotal - equalShare * freeMembers.length;
  const shares = members.map(member => {
    const freeIndex = freeMembers.indexOf(member);
    // 체크를 해제한 사람은 0원입니다. 고친 금액은 customShares 에 남겨 두었다가
    // 다시 체크하면 되살립니다.
    const amount =
      checkedMembers.indexOf(member) < 0
        ? 0
        : freeIndex >= 0
          ? equalShare + (freeIndex === 0 ? remainder : 0)
          : customShares[member.member_id];
    return { member_id: member.member_id, nickname: member.nickname, amount };
  });
  const sharesTotal = shares.reduce((sum, share) => sum + share.amount, 0);

  const selectedPlace = places.find(
    place => place.course_place_id === coursePlaceId,
  );
  const title =
    mode === 'PLACE'
      ? (selectedPlace?.place.place_name ?? '').slice(0, MAX_TITLE_LENGTH)
      : freePlaceName.trim();
  const isSharesMatched = sharesTotal === total;
  const canSubmit =
    total > 0 &&
    title !== '' &&
    date !== null &&
    checkedMembers.length > 0 &&
    isSharesMatched &&
    // 구성원을 다시 받는 중이거나 받지 못했으면 옛 목록으로 등록하지 않게 합니다.
    !tripQuery.isFetching &&
    !tripQuery.isError &&
    !createExpense.isPending;

  const request: CreateExpenseRequest = {
    title,
    amount: total,
    date: date ?? '',
    course_place_id:
      mode === 'PLACE' ? (selectedPlace?.course_place_id ?? null) : null,
    // 체크를 해제한 사람은 청구 대상이 아니므로 보내지 않습니다.
    split_with_user_id: shares
      .filter(share => !excludedIds.includes(share.member_id))
      .map(({ member_id, amount }) => ({ member_id, amount })),
  };
  const requestKey = JSON.stringify(request);
  const errorMessage =
    failure !== null &&
    (failure.requestKey === null || failure.requestKey === requestKey)
      ? failure.message
      : null;

  const handleSelectDay = (key: string) => {
    setChosenKey(key);
    setCoursePlaceId(null);
  };

  const handleChangeTotal = (value: number) => {
    setTotal(value);
    setCustomShares({});
  };

  const handleToggleMember = (memberId: number) => {
    setExcludedIds(current =>
      current.includes(memberId)
        ? current.filter(item => item !== memberId)
        : [...current, memberId],
    );
    // 직접 고친 금액은 체크를 해제했다 다시 체크해도 남겨 둡니다.
  };

  const moveToExpenses = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace({
      pathname: '/trips/[tripId]/expenses',
      params: { tripId },
    });
  };

  // 안내만 닫고 입력 화면에 남습니다.
  const handleCloseAccountNotice = () => {
    setIsNoticeDismissed(true);
  };

  const handleConfirmAccountNotice = () => {
    setIsNoticeDismissed(true);
    // 계좌 등록 화면에서 돌아올 때 지출 등록 화면이 아니라 지출 페이지로 복귀하도록 교체 이동합니다.
    // 직접 진입해 이전 스택이 없는 경우를 위해 복귀할 여행 id 도 함께 전달합니다.
    router.replace({
      pathname: '/profile/edit',
      params: { returnTripId: tripId },
    });
  };

  const handleSubmit = () => {
    if (isSubmitLockedRef.current) return;
    isSubmitLockedRef.current = true;
    setFailure(null);
    createExpense.mutate(request, {
      onSuccess: moveToExpenses,
      // 입력값은 그대로 두어 다시 시도할 수 있습니다. 웹에서도 보이도록 화면에 표시합니다.
      onError: error => {
        isSubmitLockedRef.current = false;
        // 그사이 구성원이 나갔거나 장소가 빠졌으면 다시 받아, 남아 있는 것에서 고르게 합니다.
        if (
          error instanceof ApiError &&
          error.code === ErrorCode.INVALID_SPLIT_MEMBER
        ) {
          tripQuery.refetch();
          setFailure({
            requestKey: null,
            message:
              '지출을 등록하지 못했어요. 멤버가 바뀌었어요. 나눌 사람을 확인해 주세요.',
          });
          return;
        }
        if (isCoursePlaceNotFound(error)) {
          coursesQuery.refetch();
          setFailure({
            requestKey: null,
            message:
              '지출을 등록하지 못했어요. 일정이 바뀌어 다시 불러왔어요. 장소를 다시 골라 주세요.',
          });
          return;
        }
        setFailure({
          requestKey,
          message: `지출을 등록하지 못했어요. ${error.message} 지출 목록에서 등록 여부를 확인해 주세요.`,
        });
      },
    });
  };

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior="padding"
        keyboardVerticalOffset={headerHeight}
      >
        <View style={styles.chips}>
          <DayChips
            isMuted
            options={options}
            selectedKey={selectedKey}
            onSelect={handleSelectDay}
          />
        </View>
        <ScrollView {...scrollProps} keyboardShouldPersistTaps="handled">
          <View ref={contentRef} style={styles.content}>
            <View style={styles.card}>
              <AppText style={styles.cardTitle}>어디서 썼나요?</AppText>
              {day !== null && (
                <View style={styles.toggle}>
                  <PressableScale
                    accessibilityRole="button"
                    containerStyle={styles.toggleSlot}
                    style={[
                      styles.toggleItem,
                      mode === 'PLACE' && styles.toggleOn,
                    ]}
                    onPress={() => setChosenMode('PLACE')}
                  >
                    <AppText style={styles.toggleLabel}>{day}일차 장소</AppText>
                  </PressableScale>
                  <PressableScale
                    accessibilityRole="button"
                    containerStyle={styles.toggleSlot}
                    style={[
                      styles.toggleItem,
                      mode === 'FREE' && styles.toggleOn,
                    ]}
                    onPress={() => setChosenMode('FREE')}
                  >
                    <AppText style={styles.toggleLabel}>장소 없이 기록</AppText>
                  </PressableScale>
                </View>
              )}
              {mode === 'FREE' ? (
                <Input
                  accessibilityLabel="장소 직접 입력"
                  placeholder="장소나 항목을 입력해 주세요"
                  value={freePlaceName}
                  maxLength={MAX_TITLE_LENGTH}
                  onChangeText={setFreePlaceName}
                  onFocus={handleFocus}
                />
              ) : places.length === 0 ? (
                <AppText style={styles.empty}>
                  이 일차에 담은 장소가 없어요.
                </AppText>
              ) : (
                <View style={styles.places}>
                  {places.map(({ course_place_id: itemId, place }) => (
                    <PressableScale
                      key={itemId}
                      accessibilityRole="radio"
                      accessibilityState={{
                        selected: itemId === coursePlaceId,
                      }}
                      style={[
                        styles.place,
                        itemId === coursePlaceId && styles.placeOn,
                      ]}
                      onPress={() => setCoursePlaceId(itemId)}
                    >
                      <AppText style={styles.placeName}>
                        {place.place_name}
                      </AppText>
                      {place.detail !== null && (
                        <AppText style={styles.placeDetail}>
                          {place.detail}
                        </AppText>
                      )}
                    </PressableScale>
                  ))}
                </View>
              )}
            </View>

            {day === null && (
              <View style={styles.card}>
                <AppText style={styles.cardTitle}>언제 썼나요?</AppText>
                <AppText style={styles.empty}>
                  {date ?? '날짜를 선택해 주세요.'}
                </AppText>
                <ExpenseDatePicker value={etcDate} onChange={setEtcDate} />
              </View>
            )}

            <View style={styles.card}>
              <AppText style={styles.cardTitle}>얼마를 썼나요?</AppText>
              <AmountInput
                accessibilityLabel="지출 금액"
                value={total}
                onChange={handleChangeTotal}
                onFocus={handleFocus}
              />
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <AppText style={styles.cardTitle}>정산</AppText>
                <PressableScale
                  feedback="fade"
                  accessibilityRole="button"
                  hitSlop={Spacing.sm}
                  onPress={() => setCustomShares({})}
                >
                  <AppText style={styles.equalButton}>똑같이 나누기</AppText>
                </PressableScale>
              </View>
              {shares.map(share => (
                <ShareRow
                  key={share.member_id}
                  memberId={share.member_id}
                  nickname={share.nickname}
                  amount={share.amount}
                  isChecked={!excludedIds.includes(share.member_id)}
                  isAmountDisabled={total === 0}
                  onToggle={() => handleToggleMember(share.member_id)}
                  onFocusAmount={handleFocus}
                  onChangeAmount={amount =>
                    setCustomShares(current => ({
                      ...current,
                      [share.member_id]: Math.min(amount, total),
                    }))
                  }
                />
              ))}
              {total === 0 && (
                <AppText style={styles.empty}>
                  지출 금액을 입력하면 사람별 금액을 고칠 수 있어요.
                </AppText>
              )}
              {!isSharesMatched && total > 0 && (
                <AppText style={styles.warning}>
                  사람별 금액의 합이 지출 금액과 달라요.
                </AppText>
              )}
            </View>
          </View>
        </ScrollView>
        <View style={styles.footer}>
          {day === null && date === null && (
            <AppText style={styles.warning}>지출 날짜를 선택해 주세요.</AppText>
          )}
          {day !== null && !isCourseDateReady && (
            <>
              <AppText style={styles.warning}>
                {coursesQuery.isFetching
                  ? '최신 일정을 불러오는 중이에요.'
                  : '최신 일정을 불러오지 못했어요. 다시 시도해 주세요.'}
              </AppText>
              {!coursesQuery.isFetching && (
                <Button
                  title="일정 다시 불러오기"
                  variant="secondary"
                  onPress={() => coursesQuery.refetch()}
                />
              )}
            </>
          )}
          {day !== null && isCourseDateReady && date === null && (
            <AppText style={styles.warning}>
              여행 날짜를 먼저 정해 주세요. 정하기 전에는 &apos;기타&apos;에서
              날짜를 골라 등록할 수 있어요.
            </AppText>
          )}
          {tripQuery.isError && !tripQuery.isFetching && (
            <>
              <AppText style={styles.warning}>
                최신 멤버를 불러오지 못했어요. 다시 시도해 주세요.
              </AppText>
              <Button
                title="멤버 다시 불러오기"
                variant="secondary"
                onPress={() => tripQuery.refetch()}
              />
            </>
          )}
          {errorMessage !== null && (
            <AppText accessibilityRole="alert" style={styles.warning}>
              {errorMessage}
            </AppText>
          )}
          <Button
            title={day === null ? '지출 등록' : '일차에 넣기'}
            size="lg"
            disabled={!canSubmit}
            onPress={handleSubmit}
          />
        </View>
      </KeyboardAvoidingView>
      {/* 등록을 한 번이라도 시도한 뒤에는 안내가 결과를 덮지 않게 띄우지 않습니다. */}
      {needsAccount && !isNoticeDismissed && createExpense.isIdle && (
        <AccountNoticeModal
          onClose={handleCloseAccountNotice}
          onConfirm={handleConfirmAccountNotice}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.background,
  },
  chips: { backgroundColor: Colors.surface },
  content: { gap: Spacing.md, padding: Spacing.md },
  card: {
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: FontSize.title,
    fontWeight: '700',
    color: Colors.black,
  },
  toggle: {
    flexDirection: 'row',
    padding: Spacing.xs,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.stroke,
  },
  toggleSlot: { flex: 1 },
  toggleItem: {
    // 배경이 없으면 선택이 바뀔 때 투명한 검정을 거쳐 회색이 비치므로, 뒤와 같은 색을 둡니다.
    backgroundColor: Colors.stroke,
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderRadius: Radius.sm,
  },
  toggleOn: { backgroundColor: Colors.surface },
  toggleLabel: { fontSize: FontSize.md, fontWeight: '700', color: Colors.navy },
  empty: { fontSize: FontSize.body, color: Colors.textSecondary },
  places: { gap: Spacing.sm },
  place: {
    // toggleItem 과 같은 이유로 카드와 같은 색을 둡니다.
    backgroundColor: Colors.surface,
    gap: Spacing.xs,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
  },
  placeOn: { borderColor: Colors.main, backgroundColor: Colors.lightBlue },
  placeName: {
    fontSize: FontSize.title,
    fontWeight: '700',
    color: Colors.black,
  },
  placeDetail: { fontSize: FontSize.xs, color: Colors.textSecondary },
  equalButton: {
    fontSize: FontSize.body,
    fontWeight: '600',
    color: Colors.blue,
  },
  warning: { fontSize: FontSize.xs, color: Colors.errorText },
  footer: { gap: Spacing.sm, padding: Spacing.md },
});
