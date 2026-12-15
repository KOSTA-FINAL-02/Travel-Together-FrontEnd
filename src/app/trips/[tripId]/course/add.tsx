import { router, useLocalSearchParams } from 'expo-router';
import { ChevronDown, Search } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MOCK_PLACES, MOCK_TRIP_DAYS } from '@/api/place.mock';
import { AppText } from '@/components/app-text';
import { AddPlaceItem } from '@/components/course/add-place-item';
import {
  type PlaceFilter,
  PlaceFilterChips,
} from '@/components/course/place-filter-chips';
import { DayPickerSheet } from '@/components/day-picker-sheet';
import { type MapPlace, PlaceMap } from '@/components/place-map';
import {
  Colors,
  FontFamily,
  FontSize,
  Radius,
  Shadow,
  Spacing,
} from '@/constants/theme';
import type { Place } from '@/types/place';

export default function CourseAddScreen() {
  // day 는 일차를 고르고 들어온 경우에만 있습니다.
  const { tripId, day } = useLocalSearchParams<{
    tripId: string;
    day?: string;
  }>();
  const [places, setPlaces] = useState(MOCK_PLACES);
  const [keyword, setKeyword] = useState('');
  const [searchedKeyword, setSearchedKeyword] = useState('');
  const [filter, setFilter] = useState<PlaceFilter>('ALL');
  const [pickingPlace, setPickingPlace] = useState<Place | null>(null);

  const visiblePlaces = places.filter(
    place =>
      matchesFilter(place, filter) &&
      place.place_name.includes(searchedKeyword),
  );
  const mapPlaces: MapPlace[] = visiblePlaces.map((place, index) => ({
    id: String(place.place_id),
    order: index + 1,
    name: place.place_name,
    latitude: place.y,
    longitude: place.x,
  }));

  function handleSearch() {
    setSearchedKeyword(keyword.trim());
  }

  function handlePressPlace(placeId: string) {
    router.push({
      pathname: '/places/[placeId]',
      params: { placeId, tripId, ...(day && { day }) },
    });
  }

  function updatePlace(placeId: number, changes: Partial<Place>) {
    setPlaces(current =>
      current.map(place =>
        place.place_id === placeId ? { ...place, ...changes } : place,
      ),
    );
  }

  function handleAdd(place: Place) {
    if (day) {
      updatePlace(place.place_id, { days: addDay(place.days, Number(day)) });
    } else {
      setPickingPlace(place);
    }
  }

  function handleRemove(place: Place) {
    updatePlace(place.place_id, {
      days: place.days.filter(item => item !== Number(day)),
    });
  }

  function handlePickDay(place: Place, pickedDay: number) {
    updatePlace(place.place_id, { days: addDay(place.days, pickedDay) });
    setPickingPlace(null);
  }

  return (
    <View style={styles.screen}>
      <View style={styles.mapArea}>
        <PlaceMap places={mapPlaces} onMarkerPress={handlePressPlace} />
        <View style={styles.searchOverlay} pointerEvents="box-none">
          <View style={styles.searchRow}>
            <View style={styles.searchBox}>
              <View style={styles.region}>
                <AppText style={styles.regionLabel}>정선</AppText>
                <ChevronDown size={FontSize.title} color={Colors.black} />
              </View>
              <TextInput
                accessibilityLabel="장소 검색어"
                style={styles.searchInput}
                value={keyword}
                placeholder="검색어를 입력해주세요"
                placeholderTextColor={Colors.textHint}
                returnKeyType="search"
                onChangeText={setKeyword}
                onSubmitEditing={handleSearch}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="검색"
              onPress={handleSearch}
            >
              <View style={styles.searchButton}>
                <Search size={FontSize.title} color={Colors.textSecondary} />
              </View>
            </Pressable>
          </View>
          <PlaceFilterChips selected={filter} onSelect={setFilter} />
        </View>
      </View>

      <SafeAreaView style={styles.panel} edges={['bottom']}>
        <FlatList
          data={visiblePlaces}
          keyExtractor={place => String(place.place_id)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <AppText accessibilityRole="header" style={styles.panelTitle}>
              장소
            </AppText>
          }
          ListEmptyComponent={
            <AppText style={styles.empty}>검색 결과가 없어요.</AppText>
          }
          renderItem={({ item }) => (
            <AddPlaceItem
              name={item.place_name}
              detail={item.detail}
              address={item.address}
              days={item.days}
              selectedDay={day ? Number(day) : null}
              isInSelectedDay={item.days.includes(Number(day))}
              isBookmarked={item.is_bookmarked}
              onPress={() => handlePressPlace(String(item.place_id))}
              onAdd={() => handleAdd(item)}
              onRemove={() => handleRemove(item)}
              onToggleBookmark={() =>
                updatePlace(item.place_id, {
                  is_bookmarked: !item.is_bookmarked,
                })
              }
            />
          )}
        />
      </SafeAreaView>

      {/* 이미 담긴 일차는 고를 수 없게 뺍니다. */}
      {pickingPlace !== null && (
        <DayPickerSheet
          placeName={pickingPlace.place_name}
          days={MOCK_TRIP_DAYS.filter(
            item => !pickingPlace.days.includes(item),
          )}
          onSubmit={picked => handlePickDay(pickingPlace, picked)}
          onClose={() => setPickingPlace(null)}
        />
      )}
    </View>
  );
}

function addDay(days: number[], day: number) {
  return [...days, day].sort((a, b) => a - b);
}

function matchesFilter(place: Place, filter: PlaceFilter) {
  if (filter === 'ALL') return true;
  if (filter === 'BOOKMARK') return place.is_bookmarked;
  return place.category_code === filter;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  mapArea: { height: '43%' },
  searchOverlay: {
    position: 'absolute',
    top: Spacing.md,
    left: 0,
    right: 0,
    gap: Spacing.xs,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  searchBox: {
    flex: 1,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.stroke,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
  },
  region: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  regionLabel: { fontSize: FontSize.body, color: Colors.black },
  searchInput: {
    flex: 1,
    minWidth: 0,
    fontFamily: FontFamily.base,
    fontSize: FontSize.title,
    color: Colors.text,
  },
  searchButton: {
    width: 45,
    height: 45,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  panel: {
    flex: 1,
    marginTop: -Radius.lg,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    backgroundColor: Colors.surface,
  },
  listContent: { padding: Spacing.md, gap: Spacing.md },
  panelTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.black,
    marginBottom: Spacing.sm,
  },
  empty: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
