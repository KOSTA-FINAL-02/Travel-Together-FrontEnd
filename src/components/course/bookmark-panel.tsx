import { FlatList, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { BookmarkPlaceItem } from '@/components/course/bookmark-place-item';
import { PanelHeader } from '@/components/course/panel-header';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import type { Place } from '@/types/place';

/** 북마크 목록의 한 줄에 필요한 값 */
export type BookmarkRow = {
  place: Place;
  /** 이 여행의 코스에 담긴 일차들 (코스 데이터로 계산) */
  days: number[];
};

type BookmarkPanelProps = {
  rows: BookmarkRow[];
  /** 지도에서 마커를 누른 장소 */
  highlightedPlaceId: number | null;
  onPressPlace: (placeId: number) => void;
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
  highlightedPlaceId,
  onPressPlace,
  onToggleBookmark,
  onPressAddPlace,
}: BookmarkPanelProps) {
  return (
    <View style={styles.panel}>
      <PanelHeader title="북마크">
        <Button title="장소 추가" onPress={onPressAddPlace} />
      </PanelHeader>
      <FlatList
        style={styles.list}
        data={rows}
        keyExtractor={row => String(row.place.place_id)}
        // 강조는 data 밖의 값이라, 바뀌면 줄을 다시 그리도록 알려 줍니다.
        extraData={highlightedPlaceId}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <AppText style={styles.empty}>북마크한 장소가 없어요.</AppText>
        }
        renderItem={({ item }) => (
          <BookmarkPlaceItem
            name={item.place.place_name}
            detail={item.place.detail}
            address={item.place.address}
            days={item.days}
            isBookmarked={item.place.is_bookmarked}
            isHighlighted={item.place.place_id === highlightedPlaceId}
            onPress={() => onPressPlace(item.place.place_id)}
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
  empty: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
