import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Bookmark, ChevronRight, MapPin } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PressableScale } from '@/components/pressable-scale';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import type { RecommendedPlace } from '@/types/assistant';

const THUMBNAIL_SIZE = 44;
/** 말풍선이 길어지지 않게 처음에는 이만큼만 보여 줍니다. */
const PREVIEW_COUNT = 3;

/** 1000m부터는 km로 보여 줍니다. */
function formatDistance(meters: number) {
  return meters < 1000 ? `${meters}m` : `${(meters / 1000).toFixed(1)}km`;
}

type RecommendedPlacesProps = {
  tripId: number;
  places: RecommendedPlace[];
};

/** AI 비서가 추천한 장소 목록. 답변 말풍선 안에 들어가며, 누르면 장소 상세로 갑니다. */
export function RecommendedPlaces({ tripId, places }: RecommendedPlacesProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const visible = isExpanded ? places : places.slice(0, PREVIEW_COUNT);
  const hiddenCount = places.length - visible.length;

  return (
    <View style={styles.list}>
      {visible.map(place => (
        <PressableScale
          feedback="fade"
          key={place.place_id}
          accessibilityRole="button"
          accessibilityLabel={`${place.place_name} 상세 보기`}
          onPress={() =>
            router.push({
              pathname: '/places/[placeId]',
              params: { placeId: String(place.place_id), tripId },
            })
          }
          style={styles.row}
        >
          {place.thumbnail_url ? (
            <Image
              source={{ uri: place.thumbnail_url }}
              style={styles.thumbnail}
              contentFit="cover"
            />
          ) : (
            <View style={[styles.thumbnail, styles.noThumbnail]}>
              <MapPin size={FontSize.lg} color={Colors.brand} />
            </View>
          )}
          <View style={styles.info}>
            <View style={styles.nameRow}>
              <AppText style={styles.name} numberOfLines={1}>
                {place.place_name}
              </AppText>
              {place.is_bookmarked && (
                <Bookmark
                  size={FontSize.xs}
                  color={Colors.progress}
                  fill={Colors.progress}
                  accessibilityLabel="북마크한 장소"
                />
              )}
            </View>
            <AppText style={styles.distance} numberOfLines={1}>
              {place.day}일차 {place.near_place_name}에서 약{' '}
              {formatDistance(place.distance_meters)}
            </AppText>
          </View>
          <ChevronRight size={FontSize.title} color={Colors.textHint} />
        </PressableScale>
      ))}
      {hiddenCount > 0 && (
        <PressableScale
          feedback="fade"
          accessibilityRole="button"
          onPress={() => setIsExpanded(true)}
          style={styles.more}
        >
          <AppText style={styles.moreLabel}>{hiddenCount}곳 더 보기</AppText>
        </PressableScale>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { marginTop: Spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  thumbnail: {
    width: THUMBNAIL_SIZE,
    height: THUMBNAIL_SIZE,
    borderRadius: Radius.sm,
  },
  noThumbnail: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.highlight,
  },
  info: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  name: {
    flexShrink: 1,
    fontSize: FontSize.body,
    fontWeight: '700',
    color: Colors.text,
  },
  distance: { fontSize: FontSize.xs, color: Colors.textSecondary },
  more: {
    alignItems: 'center',
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  moreLabel: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.brand },
});
