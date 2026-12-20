import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { BookmarkPlaceItem } from '@/components/course/bookmark-place-item';
import { PanelHeader } from '@/components/course/panel-header';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import type { TripPlaceSummary } from '@/types/place';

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
  /** 지도에서 마커를 누른 장소 */
  highlightedPlaceId: number | null;
  /** 이 여행의 코스를 바꾸는 중(담기·삭제·옮기기)이면 true. 줄의 [일정 추가]를 모두 막습니다. */
  isUpdatingCourse: boolean;
  onPressPlace: (placeId: number) => void;
  /** 줄의 [일정 추가]: 담을 일차를 고르는 창을 엽니다. */
  onAddPlace: (place: TripPlaceSummary) => void;
  onToggleBookmark: (placeId: number) => void;
  /** 제목 줄의 [장소 추가] 버튼 */
  onPressAddPlace: () => void;
};

/**
 * 코스 탭에서 북마크 칩을 골랐을 때의 아래 패널.
 * 제목 줄은 고정되고, 그 아래 북마크한 장소 목록만 스크롤됩니다.
 */
export function BookmarkPanel({
  rows,
  isLoading,
  hasError,
  onRetry,
  highlightedPlaceId,
  isUpdatingCourse,
  onPressPlace,
  onAddPlace,
  onToggleBookmark,
  onPressAddPlace,
}: BookmarkPanelProps) {
  return (
    <View style={styles.panel}>
      <PanelHeader title="북마크">
        <Button title="장소 추가" size="sm" onPress={onPressAddPlace} />
      </PanelHeader>
      <FlatList
        style={styles.list}
        data={rows}
        keyExtractor={row => String(row.place.place_id)}
        // 강조·코스 바꾸는 중은 data 밖의 값이라, 바뀌면 줄을 다시 그리도록 알려 줍니다.
        extraData={[highlightedPlaceId, isUpdatingCourse]}
        contentContainerStyle={styles.listContent}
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
    paddingHorizontal: Spacing.md,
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
