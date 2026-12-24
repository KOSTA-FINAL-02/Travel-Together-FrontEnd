import { useCallback, useRef } from 'react';
import {
  ActivityIndicator,
  FlatList,
  type FlatListProps,
  StyleSheet,
  View,
} from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { BookmarkPlaceItem } from '@/components/course/bookmark-place-item';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import type { TripPlaceSummary } from '@/types/place';

/** 목록을 스크롤할 때 줄이 이만큼 보여야 맨 위 장소로 칩니다. */
const VIEWABILITY_CONFIG = { itemVisiblePercentThreshold: 60 };

/** 북마크 목록의 한 줄에 필요한 값 */
export type BookmarkRow = {
  place: TripPlaceSummary;
  /** 이 여행의 코스에 담긴 일차들 (코스 데이터로 계산) */
  days: number[];
};

type BookmarkPanelProps = {
  rows: BookmarkRow[];
  /** 북마크 목록을 처음 받는 중 */
  isLoading: boolean;
  /** 북마크 목록을 받지 못함 */
  hasError: boolean;
  onRetry: () => void;
  /** 지도에서 보고 있는 장소(마커를 눌렀거나 스크롤해 맨 위에 온 장소) */
  highlightedPlaceId: number | null;
  /** 이 여행의 코스를 바꾸는 중(담기·삭제·옮기기)이면 true. 줄의 [일정 추가]를 모두 막습니다. */
  isUpdatingCourse: boolean;
  onPressPlace: (placeId: number) => void;
  /** 스크롤이 멈췄을 때 맨 위에 보이는 장소 */
  onScrollToPlace: (placeId: number) => void;
  /** 줄의 [일정 추가]: 담을 일차를 고르는 창을 엽니다. */
  onAddPlace: (place: TripPlaceSummary) => void;
  onToggleBookmark: (placeId: number) => void;
};

/**
 * 코스 탭에서 북마크 칩을 골랐을 때 시트 안에 보이는 북마크 목록.
 * 제목 줄은 시트를 끄는 자리라 화면(course.tsx)이 시트에 따로 넘깁니다.
 */
export function BookmarkPanel({
  rows,
  isLoading,
  hasError,
  onRetry,
  highlightedPlaceId,
  isUpdatingCourse,
  onPressPlace,
  onScrollToPlace,
  onAddPlace,
  onToggleBookmark,
}: BookmarkPanelProps) {
  const firstVisibleRef = useRef<BookmarkRow | null>(null);
  const handleViewableItemsChanged = useCallback<
    NonNullable<FlatListProps<BookmarkRow>['onViewableItemsChanged']>
  >(({ viewableItems }) => {
    firstVisibleRef.current = viewableItems[0]?.item ?? null;
  }, []);

  function handleScrollStop() {
    const row = firstVisibleRef.current;
    if (row !== null) onScrollToPlace(row.place.place_id);
  }

  return (
    <View style={styles.panel}>
      <FlatList
        style={styles.list}
        data={rows}
        keyExtractor={row => String(row.place.place_id)}
        // 강조·코스 바꾸는 중은 data 밖의 값이라, 바뀌면 줄을 다시 그리도록 알려 줍니다.
        extraData={[highlightedPlaceId, isUpdatingCourse]}
        contentContainerStyle={styles.listContent}
        viewabilityConfig={VIEWABILITY_CONFIG}
        onViewableItemsChanged={handleViewableItemsChanged}
        onMomentumScrollEnd={handleScrollStop}
        // 튕기지 않고 손을 뗀 경우에는 onMomentumScrollEnd 가 오지 않습니다.
        onScrollEndDrag={event => {
          const speed = Math.abs(event.nativeEvent.velocity?.y ?? 0);
          if (speed < 0.1) handleScrollStop();
        }}
        ListEmptyComponent={
          isLoading ? (
            <ActivityIndicator color={Colors.blue} />
          ) : hasError ? (
            <View style={styles.errorBox}>
              <AppText style={styles.empty}>
                북마크를 불러오지 못했어요.
              </AppText>
              <Button title="다시 시도" variant="secondary" onPress={onRetry} />
            </View>
          ) : (
            <AppText style={styles.empty}>북마크한 장소가 없어요.</AppText>
          )
        }
        renderItem={({ item }) => (
          <BookmarkPlaceItem
            name={item.place.place_name}
            detail={item.place.detail}
            address={item.place.address}
            days={item.days}
            isBookmarked={item.place.is_bookmarked}
            isHighlighted={item.place.place_id === highlightedPlaceId}
            isAddDisabled={isUpdatingCourse}
            onPress={() => onPressPlace(item.place.place_id)}
            onAdd={() => onAddPlace(item.place)}
            onToggleBookmark={() => onToggleBookmark(item.place.place_id)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1 },
  list: { flex: 1 },
  listContent: {
    gap: Spacing.md,
    // 나머지 왼쪽 여백은 줄이 가져, 강조 배경이 그만큼 바깥에서 시작합니다.
    paddingLeft: Spacing.sm,
    paddingRight: Spacing.md,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.md,
  },
  errorBox: { gap: Spacing.sm },
  empty: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
