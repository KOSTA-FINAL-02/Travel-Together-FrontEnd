import { useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, View } from 'react-native';

import { ApiError } from '@/api/client';
import { ErrorCode } from '@/api/error-code';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { PopInView } from '@/components/pop-in-view';
import { PressableScale } from '@/components/pressable-scale';
import { SelectBox } from '@/components/select-box';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { useRegions } from '@/hooks/use-place';
import { useSetTripRegion } from '@/hooks/use-trip';

type RegionModalProps = {
  tripId: string;
  /** [나중에 고르기] */
  onPostpone: () => void;
};

/**
 * 방장이 여행 지역을 정하는 가운데 창. 열 때만 렌더링합니다.
 * 저장되면 여행 정보의 지역이 채워져, 이 창을 띄운 화면이 창을 닫습니다.
 * 고르기 → 확인 두 단계입니다. 한 번 정하면 바꿀 수 없어, 확인에서 [이 지역으로 정하기]를 눌러야 저장합니다.
 * 실수로 닫히지 않게 바깥을 눌러도 닫지 않습니다.
 */
export function RegionModal({ tripId, onPostpone }: RegionModalProps) {
  const [groupId, setGroupId] = useState<number | null>(null);
  const [regionId, setRegionId] = useState<number | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const {
    data: groups,
    isPending,
    isError,
    isFetching,
    refetch,
  } = useRegions();
  const {
    mutate,
    isPending: isSaving,
    error,
    reset,
  } = useSetTripRegion(tripId);

  // 목록을 다시 받아 고른 지역이 사라졌으면 고르지 않은 것으로 봅니다.
  const group = groups?.find(item => item.region_group_id === groupId);
  const region = group?.regions.find(item => item.region_id === regionId);
  const isConfirmStep =
    isConfirming && group !== undefined && region !== undefined;

  function handleSelectGroup(nextGroupId: number) {
    if (nextGroupId === groupId) return;
    reset();
    setIsConfirming(false);
    setGroupId(nextGroupId);
    const regions =
      groups?.find(item => item.region_group_id === nextGroupId)?.regions ?? [];
    // 세부 지역이 하나뿐이면(대구·대전·울산) 바로 골라 줍니다.
    setRegionId(regions.length === 1 ? regions[0].region_id : null);
  }

  function handleSelectRegion(nextRegionId: number) {
    reset();
    setIsConfirming(false);
    setRegionId(nextRegionId);
  }

  function handlePickAgain() {
    reset();
    setIsConfirming(false);
  }

  function handleSave() {
    if (region === undefined || isSaving) return;
    mutate(region.region_id, {
      onError: saveError => {
        if (!isRegionNotFound(saveError)) return;
        // 서버에 없는 지역입니다. 목록을 다시 받아 처음부터 고르게 합니다.
        setIsConfirming(false);
        setGroupId(null);
        setRegionId(null);
        void refetch();
      },
    });
  }

  /** 안드로이드 뒤로 가기: 확인에서는 고르기로, 고르기에서는 [나중에 고르기]와 같습니다. */
  function handleRequestClose() {
    if (isSaving) return;
    if (isConfirmStep) handlePickAgain();
    else onPostpone();
  }

  const errorMessage = error === null ? null : getSaveErrorMessage(error);

  return (
    <Modal
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={handleRequestClose}
    >
      <View style={styles.container}>
        <View style={styles.backdrop} />
        <PopInView accessibilityViewIsModal style={styles.card}>
          {isConfirmStep ? (
            <>
              <View style={styles.confirmTexts}>
                <AppText style={styles.regionName}>
                  {/* 대구·대전·울산은 큰 지역과 세부 지역의 이름이 같아 한 번만 적습니다. */}
                  {group.region_group_name === region.region_name
                    ? region.region_name
                    : `${group.region_group_name} ${region.region_name}`}
                </AppText>
                <AppText accessibilityRole="header" style={styles.title}>
                  이 지역으로 정할까요?
                </AppText>
                <AppText style={styles.message}>
                  한 번 정하면 바꿀 수 없어요.
                </AppText>
              </View>
              {errorMessage !== null && (
                <AppText accessibilityRole="alert" style={styles.error}>
                  {errorMessage}
                </AppText>
              )}
              <View style={styles.row}>
                <View style={styles.half}>
                  <Button
                    title="다시 고르기"
                    variant="secondary"
                    disabled={isSaving}
                    onPress={handlePickAgain}
                  />
                </View>
                <View style={styles.half}>
                  <Button
                    title={isSaving ? '저장하는 중…' : '이 지역으로 정하기'}
                    disabled={isSaving}
                    onPress={handleSave}
                  />
                </View>
              </View>
            </>
          ) : (
            <>
              <AppText accessibilityRole="header" style={styles.title}>
                여행 지역 선택
              </AppText>
              {groups !== undefined ? (
                <View style={styles.row}>
                  <View style={styles.groupBox}>
                    <SelectBox
                      label="지역"
                      options={groups.map(item => ({
                        value: item.region_group_id,
                        label: item.region_group_name,
                      }))}
                      value={group?.region_group_id ?? null}
                      onSelect={handleSelectGroup}
                    />
                  </View>
                  <View style={styles.regionBox}>
                    <SelectBox
                      label="세부 지역"
                      options={(group?.regions ?? []).map(item => ({
                        value: item.region_id,
                        label: item.region_name,
                      }))}
                      value={region?.region_id ?? null}
                      isDisabled={group === undefined}
                      onSelect={handleSelectRegion}
                    />
                  </View>
                </View>
              ) : isPending && !isError ? (
                <ActivityIndicator color={Colors.main} />
              ) : (
                <>
                  <AppText style={styles.message}>
                    지역을 불러오지 못했어요.
                  </AppText>
                  <Button
                    title={isFetching ? '다시 불러오는 중…' : '다시 시도'}
                    variant="secondary"
                    disabled={isFetching}
                    onPress={() => void refetch()}
                  />
                </>
              )}
              {errorMessage !== null && (
                <AppText accessibilityRole="alert" style={styles.error}>
                  {errorMessage}
                </AppText>
              )}
              <Button
                title="확인"
                disabled={region === undefined}
                onPress={() => setIsConfirming(true)}
              />
              <PressableScale
                feedback="fade"
                accessibilityRole="button"
                hitSlop={Spacing.sm}
                containerStyle={styles.postpone}
                onPress={onPostpone}
              >
                <AppText style={styles.postponeText}>나중에 고르기</AppText>
              </PressableScale>
            </>
          )}
        </PopInView>
      </View>
    </Modal>
  );
}

function isRegionNotFound(error: unknown) {
  return error instanceof ApiError && error.code === ErrorCode.REGION_NOT_FOUND;
}

function getSaveErrorMessage(error: Error) {
  if (isRegionNotFound(error)) {
    return '지역 목록이 바뀌었어요. 다시 골라 주세요.';
  }
  return error.message;
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: Spacing.lg },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.black,
    opacity: 0.3,
  },
  card: {
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: Radius.card,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  title: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text,
    textAlign: 'center',
  },
  row: { flexDirection: 'row', gap: Spacing.sm },
  half: { flex: 1 },
  // 세부 지역 이름이 더 길어 오른쪽을 넓게 둡니다.
  groupBox: { flex: 2 },
  regionBox: { flex: 3 },
  confirmTexts: { gap: Spacing.sm },
  regionName: {
    fontSize: FontSize.title,
    fontWeight: '700',
    color: Colors.blue,
    textAlign: 'center',
  },
  message: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  error: {
    fontSize: FontSize.body,
    color: Colors.errorText,
    textAlign: 'center',
  },
  postpone: { alignSelf: 'center' },
  postponeText: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    textDecorationLine: 'underline',
  },
});
