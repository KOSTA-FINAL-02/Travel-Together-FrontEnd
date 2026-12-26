import { useIsFocused } from 'expo-router';
import { LocateFixed } from 'lucide-react-native';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  type FlatListProps,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { BottomTabFadeView } from '@/components/bottom-tab-fade-view';
import { Button } from '@/components/button';
import { type MapFocus, type MapPlace, PlaceMap } from '@/components/place-map';
import {
  type PlaceCategoryFilter,
  PlaceCategoryChips,
} from '@/components/place-category-chips';
import { getDetailHeight } from '@/components/place/place-detail-sheet';
import { PlaceSearchBar } from '@/components/place-search-bar';
import { PlaceSearchItem } from '@/components/place/place-search-item';
import { PEEK_HEIGHT, PlaceSearchSheet } from '@/components/place-search-sheet';
import { PressableScale } from '@/components/pressable-scale';
import { PLACE_CATEGORIES } from '@/constants/place-category';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import { useMyLocation } from '@/hooks/use-my-location';
import { useSearchPlaces } from '@/hooks/use-place';
import { usePlaceDetailSheet } from '@/hooks/use-place-detail-sheet';

/** 펼친 바텀시트의 높이(화면 높이 대비) */
const SHEET_HEIGHT_RATIO = 0.35;
/** 검색창 줄 + 카테고리 칩 줄의 높이 */
const SEARCH_AREA_HEIGHT = 48 + 40;

/** 목록을 스크롤할 때 줄이 이만큼 보여야 맨 위 장소로 칩니다. */
const VIEWABILITY_CONFIG = { itemVisiblePercentThreshold: 60 };

export default function MapScreen() {
  const isFocused = useIsFocused();
  // 하단 탭은 앱을 켤 때 모든 탭 화면을 미리 그립니다.
  // 지도와 위치 조회는 이 탭을 처음 열 때 시작하고, 한 번 연 뒤에는 보던 상태를 유지합니다.
  const [hasOpened, setHasOpened] = useState(isFocused);
  if (isFocused && !hasOpened) setHasOpened(true);

  return <BottomTabFadeView>{hasOpened && <MapContent />}</BottomTabFadeView>;
}

/** 지도와 장소 검색. 만들어지는 순간 지도를 불러오고 현재 위치를 받습니다. */
function MapContent() {
  const insets = useSafeAreaInsets();
  const { openedPlaceId, openPlaceDetail, closePlaceDetail } =
    usePlaceDetailSheet();
  const { height: windowHeight } = useWindowDimensions();
  const sheetHeight =
    Math.round(windowHeight * SHEET_HEIGHT_RATIO) + insets.bottom;
  const [isSheetExpanded, setIsSheetExpanded] = useState(true);
  const { location, status, refresh } = useMyLocation();
  const [keyword, setKeyword] = useState('');
  const [searchedKeyword, setSearchedKeyword] = useState('');
  const [category, setCategory] = useState<PlaceCategoryFilter>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  // 값이 바뀔 때마다 지도가 움직입니다. (같은 장소를 다시 눌러도 움직이도록)
  const [recenterKey, setRecenterKey] = useState(0);
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const listRef = useRef<FlatList<MapPlace>>(null);
  // 목록에서 지금 맨 위에 보이는 장소. 스크롤이 멈추면 지도를 그곳으로 옮깁니다.
  const firstVisibleRef = useRef<MapPlace | null>(null);
  // 손으로 넘긴 스크롤만 따라갑니다. 마커를 눌러 목록이 저절로 움직일 때는 고른 장소를 바꾸지 않습니다.
  const isUserScrollRef = useRef(false);
  const handleViewableItemsChanged = useCallback<
    NonNullable<FlatListProps<MapPlace>['onViewableItemsChanged']>
  >(({ viewableItems }) => {
    firstVisibleRef.current = viewableItems[0]?.item ?? null;
  }, []);
  const categoryId =
    PLACE_CATEGORIES.find(item => item.code === category)?.id ?? null;
  const categoryLabel =
    PLACE_CATEGORIES.find(item => item.code === category)?.label ?? null;
  const {
    data,
    isPending,
    isError,
    refetch,
    isRefetching,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetching,
    isFetchNextPageError,
    isRefetchError,
  } = useSearchPlaces({ keyword: searchedKeyword, categoryId });
  const places = data?.pages.flat() ?? [];

  // 검색어를 넣었거나 카테고리를 골랐을 때만 목록을 보여줍니다.
  const isSheetOpen = searchedKeyword !== '' || category !== null;
  const mapPlaces: MapPlace[] = isSheetOpen
    ? places.map(place => ({
        id: String(place.place_id),
        latitude: place.y,
        longitude: place.x,
      }))
    : [];
  const searchTop = insets.top + Spacing.md;
  // 시트가 지도 아래쪽을 덮는 높이. 끄는 동안에는 그대로 있다가 손을 떼면 바뀝니다.
  const openSheetHeight = isSheetExpanded
    ? sheetHeight
    : PEEK_HEIGHT + insets.bottom;
  // 시트가 없으면 아이폰만 하단 탭 바가 지도 위에 겹칩니다. 안드로이드는 지도가 탭 바 위에서 끝납니다.
  const tabBarOverlap = Platform.OS === 'ios' ? insets.bottom : 0;
  const coveredBottom = isSheetOpen ? openSheetHeight : tabBarOverlap;

  function handleSearch() {
    const trimmed = keyword.trim();
    setHighlightedId(null);
    closePlaceDetail();
    setSearchedKeyword(trimmed);
    setIsSheetExpanded(true);
  }

  function handleSelectCategory(next: PlaceCategoryFilter) {
    setHighlightedId(null);
    closePlaceDetail();
    setCategory(next);
    setIsSheetExpanded(true);
  }

  /** 장소를 고르면 검색창과 시트 사이의 보이는 영역 가운데로 지도를 옮깁니다. */
  function handleSelectPlace(placeId: string) {
    isUserScrollRef.current = false;
    setHighlightedId(placeId);
    const coveredTop = searchTop + SEARCH_AREA_HEIGHT;
    setFocus({ id: placeId, offsetY: (coveredBottom - coveredTop) / 2 });
    const index = mapPlaces.findIndex(place => place.id === placeId);
    if (index >= 0) {
      listRef.current?.scrollToIndex({ index, animated: true });
    }
  }

  /** 목록의 맨 위에 보이는 장소의 마커를 지도 가운데로 옮깁니다. 확대 단계는 그대로 둡니다. */
  function handleScrollStop() {
    const place = firstVisibleRef.current;
    if (!isUserScrollRef.current || place === null) return;
    setHighlightedId(place.id);
    const coveredTop = searchTop + SEARCH_AREA_HEIGHT;
    setFocus({
      id: place.id,
      offsetY: (coveredBottom - coveredTop) / 2,
      isZoomKept: true,
    });
  }

  /** 장소 상세를 시트로 열고, 검색창과 상세 시트 사이에 그 장소를 둡니다. */
  function handleOpenPlace(placeId: string) {
    setHighlightedId(placeId);
    openPlaceDetail(
      { placeId },
      { startHeight: coveredBottom, headerHeight: 0 },
    );
    const coveredTop = searchTop + SEARCH_AREA_HEIGHT;
    const detailHeight = getDetailHeight(coveredBottom, windowHeight);
    setFocus({ id: placeId, offsetY: (detailHeight - coveredTop) / 2 });
  }

  /** 마커를 누르면 목록에서 보여 줍니다. 상세를 보는 중이면 누른 장소의 상세로 바꿉니다. */
  function handlePressMarker(placeId: string) {
    if (openedPlaceId === null) handleSelectPlace(placeId);
    else handleOpenPlace(placeId);
  }

  async function handlePressMyLocation() {
    if (location !== null) {
      setRecenterKey(key => key + 1);
      return;
    }
    // 거부·실패 상태여도 먼저 다시 확인합니다. 설정에서 허용하고 돌아왔을 수 있습니다.
    const result = await refresh();
    if (result === 'granted') {
      setRecenterKey(key => key + 1);
    } else if (result === 'denied') {
      Alert.alert(
        '위치 권한이 필요해요',
        '설정에서 위치 권한을 허용해 주세요.',
        [
          { text: '취소', style: 'cancel' },
          { text: '설정 열기', onPress: () => void Linking.openSettings() },
        ],
      );
    }
  }

  return (
    <>
      <PlaceMap
        places={mapPlaces}
        // 검색해도 결과에 맞춰 옮기거나 확대하지 않습니다. 시트를 접고 펴도 지도는 그대로 둡니다.
        fitToPlaces={false}
        coveredBottom={coveredBottom}
        // 상태 표시줄 바로 아래, 검색창 위의 틈
        logoTop={insets.top}
        isCenterFixed
        myLocation={location}
        recenterKey={recenterKey}
        selectedIds={highlightedId === null ? undefined : [highlightedId]}
        focus={focus}
        onMarkerPress={handlePressMarker}
      />

      {/* 펼친 시트 밖(지도)을 누르면 시트를 접습니다.
          상세를 보는 동안에는 목록이 숨겨지므로 두지 않아, 다른 마커가 한 번에 눌리게 합니다. */}
      {isSheetOpen && isSheetExpanded && openedPlaceId === null && (
        <Pressable
          accessibilityLabel="검색 결과 접기"
          style={StyleSheet.absoluteFill}
          onPress={() => setIsSheetExpanded(false)}
        />
      )}

      <View
        style={[styles.searchOverlay, { top: searchTop }]}
        pointerEvents="box-none"
      >
        <PlaceSearchBar
          value={keyword}
          onChangeText={setKeyword}
          onSubmit={handleSearch}
        />
        <PlaceCategoryChips
          selected={category}
          onSelect={handleSelectCategory}
        />
        <View style={styles.locationRow} pointerEvents="box-none">
          <PressableScale
            feedback="fade"
            accessibilityRole="button"
            accessibilityLabel="내 위치로 이동"
            onPress={() => void handlePressMyLocation()}
          >
            <View style={styles.locationButton}>
              {status === 'loading' ? (
                <ActivityIndicator color={Colors.main} />
              ) : (
                <LocateFixed
                  size={FontSize.title}
                  color={location === null ? Colors.textHint : Colors.main}
                />
              )}
            </View>
          </PressableScale>
        </View>
      </View>

      {isSheetOpen && (
        <PlaceSearchSheet
          isHidden={openedPlaceId !== null}
          expandedHeight={sheetHeight}
          bottomInset={insets.bottom}
          isExpanded={isSheetExpanded}
          onExpandedChange={setIsSheetExpanded}
          header={
            <View style={styles.sheetHeader}>
              <AppText
                accessibilityRole="header"
                style={styles.sheetTitle}
                numberOfLines={1}
              >
                {getSheetTitle(searchedKeyword, categoryLabel)}
              </AppText>
            </View>
          }
        >
          {isPending ? (
            <View style={styles.center}>
              <ActivityIndicator color={Colors.main} />
            </View>
          ) : isError && data === undefined ? (
            <View style={styles.center}>
              <AppText style={styles.message}>
                검색 결과를 불러오지 못했어요.
              </AppText>
              <Button
                title={isRefetching ? '다시 불러오는 중…' : '다시 시도'}
                variant="secondary"
                disabled={isRefetching}
                onPress={() => void refetch()}
              />
            </View>
          ) : (
            <FlatList
              ref={listRef}
              data={mapPlaces}
              keyExtractor={place => place.id}
              viewabilityConfig={VIEWABILITY_CONFIG}
              onViewableItemsChanged={handleViewableItemsChanged}
              onScrollBeginDrag={() => {
                isUserScrollRef.current = true;
              }}
              onMomentumScrollEnd={handleScrollStop}
              // 튕기지 않고 손을 뗀 경우에는 onMomentumScrollEnd 가 오지 않습니다.
              onScrollEndDrag={event => {
                const speed = Math.abs(event.nativeEvent.velocity?.y ?? 0);
                if (speed < 0.1) handleScrollStop();
              }}
              extraData={highlightedId}
              contentContainerStyle={styles.listContent}
              // 끝에 가까워지면 다음 쪽을 받습니다. 실패한 뒤에는 버튼으로만 다시 시도합니다.
              onEndReachedThreshold={0.5}
              onEndReached={() => {
                // 북마크 뒤의 재조회 중에 다음 쪽을 받으면 재조회가 취소되어, 어떤 조회든 끝난 뒤에 받습니다.
                if (hasNextPage && !isFetching && !isFetchNextPageError) {
                  void fetchNextPage();
                }
              }}
              // 받아 둔 목록은 그대로 두고, 다시 받기에 실패했다는 것과 재시도를 위에 보여줍니다.
              ListHeaderComponent={
                isRefetchError ? (
                  <View style={styles.refetchError}>
                    <AppText accessibilityRole="alert" style={styles.message}>
                      목록을 새로 불러오지 못했어요.
                    </AppText>
                    <Button
                      title={isRefetching ? '다시 불러오는 중…' : '다시 시도'}
                      variant="secondary"
                      disabled={isFetching}
                      onPress={() => void refetch()}
                    />
                  </View>
                ) : undefined
              }
              ListFooterComponent={
                isFetchingNextPage ? (
                  <ActivityIndicator color={Colors.main} />
                ) : isFetchNextPageError ? (
                  <Button
                    title="더 불러오기"
                    variant="secondary"
                    disabled={isFetching}
                    onPress={() => void fetchNextPage()}
                  />
                ) : undefined
              }
              ListEmptyComponent={
                <AppText style={styles.message}>검색 결과가 없어요.</AppText>
              }
              // 화면 밖 줄은 크기를 몰라 바로 못 가므로, 가까운 곳까지 옮긴 뒤 다시 시도합니다.
              onScrollToIndexFailed={info =>
                listRef.current?.scrollToOffset({
                  offset: info.averageItemLength * info.index,
                  animated: true,
                })
              }
              renderItem={({ item, index }) => {
                const place = places[index];
                if (place === undefined) return null;
                return (
                  <PlaceSearchItem
                    name={place.place_name}
                    detail={place.detail}
                    address={place.address}
                    isHighlighted={item.id === highlightedId}
                    onPress={() => handleOpenPlace(item.id)}
                    onPressMap={() => handleSelectPlace(item.id)}
                  />
                );
              }}
            />
          )}
        </PlaceSearchSheet>
      )}
    </>
  );
}

/** 시트 제목: 검색어와 카테고리 중 있는 것을 보여줍니다. */
function getSheetTitle(keyword: string, categoryLabel: string | null) {
  if (keyword === '') return `${categoryLabel} 장소`;
  if (categoryLabel === null) return `'${keyword}' 검색 결과`;
  return `'${keyword}' ${categoryLabel} 검색 결과`;
}

const styles = StyleSheet.create({
  // 일정 추가 화면(course/add)의 검색창과 칩 간격과 같습니다.
  searchOverlay: { position: 'absolute', left: 0, right: 0, gap: Spacing.xs },
  locationRow: {
    alignItems: 'flex-end',
    marginTop: Spacing.xs,
    paddingHorizontal: Spacing.md,
  },
  locationButton: {
    width: 45,
    height: 45,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  sheetTitle: {
    flex: 1,
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.black,
  },
  listContent: { padding: Spacing.md, gap: Spacing.sm },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
  },
  refetchError: { gap: Spacing.sm },
  message: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
