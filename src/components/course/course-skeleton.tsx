import { StyleSheet, View } from 'react-native';

import { DAY_CHIP_HEIGHT, DAY_CHIP_WIDTH } from '@/components/day-chip';
import { LoadingScreen } from '@/components/loading-screen';
import { Skeleton } from '@/components/skeleton';
import { Radius, Spacing } from '@/constants/theme';

/** 장소 카드(CoursePlaceItem)와 비슷한 높이 */
const PLACE_HEIGHT = 60;
const CHIPS = [0, 1, 2, 3];
const PLACES = [0, 1, 2];

/** 코스를 처음 불러오는 동안의 자리: 일차 칩, 지도, 장소 카드 */
export function CourseSkeleton() {
  return (
    <LoadingScreen>
      <View style={styles.chips}>
        {CHIPS.map(chip => (
          <Skeleton key={chip} style={styles.chip} />
        ))}
      </View>
      <Skeleton style={styles.map} />
      {PLACES.map(place => (
        <Skeleton key={place} style={styles.place} />
      ))}
    </LoadingScreen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', gap: Spacing.sm },
  chip: {
    width: DAY_CHIP_WIDTH,
    height: DAY_CHIP_HEIGHT,
    borderRadius: Radius.md,
  },
  map: { flex: 1 },
  place: { height: PLACE_HEIGHT },
});
