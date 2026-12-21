import { router } from 'expo-router';
import { LocateFixed } from 'lucide-react-native';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { type MapFocus, type MapPlace, PlaceMap } from '@/components/place-map';
import {
  type PlaceCategoryFilter,
  PlaceCategoryChips,
} from '@/components/place-category-chips';
import { PlaceSearchBar } from '@/components/place/place-search-bar';
import { PlaceSearchItem } from '@/components/place/place-search-item';
import { PEEK_HEIGHT, PlaceSearchSheet } from '@/components/place-search-sheet';
import { PLACE_CATEGORIES } from '@/constants/place-category';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import { useRequireLogin } from '@/hooks/use-login-guard';
import { useMyLocation } from '@/hooks/use-my-location';
import { useSearchPlaces } from '@/hooks/use-place';
import { useAuthStore } from '@/stores/auth-store';

/** 펼친 바텀시트의 높이(화면 높이 대비) */
const SHEET_HEIGHT_RATIO = 0.35;
/** 검색창 줄 + 카테고리 칩 줄의 높이 */
const SEARCH_AREA_HEIGHT = 48 + 40;

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const sheetHeight =
    Math.round(windowHeight * SHEET_HEIGHT_RATIO) + insets.bottom;
  const [isSheetExpanded, setIsSheetExpanded] = useState(true);
  const runWithLogin = useRequireLogin();
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);
  const { location, status, refresh } = useMyLocation();
  const [keyword, setKeyword] = useState('');
  const [searchedKeyword, setSearchedKeyword] = useState('');
  const [category, setCategory] = useState<PlaceCategoryFilter>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  // 값이 바뀔 때마다 지도가 움직입니다. (같은 장소를 다시 눌러도 움직이도록)
  const [recenterKey, setRecenterKey] = useState(0);
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const listRef = useRef<FlatList<MapPlace>>(null);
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

  // 로그아웃되면 남은 검색 조건을 지웁니다. (조건이 남으면 로그인 없이 다시 조회하려 합니다)
  if (!isLoggedIn && (searchedKeyword !== '' || category !== null)) {
    setSearchedKeyword('');
    setCategory(null);
    setHighlightedId(null);
  }

  // 로그인한 상태에서 검색어를 넣었거나 카테고리를 골랐을 때만 목록을 보여줍니다.
  const isSheetOpen =
    isLoggedIn && (searchedKeyword !== '' || category !== null);
  const mapPlaces: MapPlace[] = isSheetOpen
    ? places.map(place => ({
        id: String(place.place_id),
        latitude: place.y,
        longitude: place.x,
      }))
    : [];
  const searchTop = insets.top + Spacing.md;

  function handleSearch() {
    const trimmed = keyword.trim();
    // 검색은 서버에 요청하므로 로그인이 필요합니다.
    runWithLogin(() => {
      setHighlightedId(null);
      setSearchedKeyword(trimmed);
      setIsSheetExpanded(true);
    });
  }

  function handleSelectCategory(next: PlaceCategoryFilter) {
    // 카테고리 조회도 서버에 요청하므로 로그인이 필요합니다.
    runWithLogin(() => {
      setHighlightedId(null);
      setCategory(next);
      setIsSheetExpanded(true);
    });
  }

  /** 장소를 고르면 검색창과 시트 사이의 보이는 영역 가운데로 지도를 옮깁니다. */
  function handleSelectPlace(placeId: string) {
    setHighlightedId(placeId);
    const coveredTop = searchTop + SEARCH_AREA_HEIGHT;
    const coveredBottom = isSheetExpanded
      ? sheetHeight
      : PEEK_HEIGHT + insets.bottom;
    setFocus({ id: placeId, offsetY: (coveredBottom - coveredTop) / 2 });
    const index = mapPlaces.findIndex(place => place.id === placeId);
    if (index >= 0) {
      listRef.current?.scrollToIndex({ index, animated: true });
    }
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
    <View style={styles.screen}>
      <PlaceMap
        places={mapPlaces}
        // 검색해도 시트를 올려도 지도 위치와 확대는 그대로 둡니다.
        fitToPlaces={false}
        myLocation={location}
        recenterKey={recenterKey}
        selectedIds={highlightedId === null ? undefined : [highlightedId]}
        focus={focus}
        onMarkerPress={handleSelectPlace}
      />

      {/* 펼친 시트 밖(지도)을 누르면 시트를 접습니다. */}
      {isSheetOpen && isSheetExpanded && (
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
          <Pressable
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
          </Pressable>
        </View>
      </View>

      {isSheetOpen && (
        <PlaceSearchSheet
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
                    onPress={() =>
                      router.push({
                        pathname: '/places/[placeId]',
                        params: { placeId: item.id },
                      })
                    }
                    onPressMap={() => handleSelectPlace(item.id)}
                  />
                );
              }}
            />
          )}
        </PlaceSearchSheet>
      )}
    </View>
  );
}

/** 시트 제목: 검색어와 카테고리 중 있는 것을 보여줍니다. */
function getSheetTitle(keyword: string, categoryLabel: string | null) {
  if (keyword === '') return `${categoryLabel} 장소`;
  if (categoryLabel === null) return `'${keyword}' 검색 결과`;
  return `'${keyword}' ${categoryLabel} 검색 결과`;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  searchOverlay: { position: 'absolute', left: 0, right: 0, gap: Spacing.sm },
  locationRow: { alignItems: 'flex-end', paddingHorizontal: Spacing.md },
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
