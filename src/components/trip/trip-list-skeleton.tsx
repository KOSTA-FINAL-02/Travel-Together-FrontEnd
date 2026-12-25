import { StyleSheet } from 'react-native';

import { LoadingScreen } from '@/components/loading-screen';
import { Skeleton } from '@/components/skeleton';
import { Radius, Spacing } from '@/constants/theme';

/** 여행 카드(TripSummaryCard)와 비슷한 높이 */
const CARD_HEIGHT = 212;

type TripListSkeletonProps = {
  /** 제목 자리의 높이. 홈은 두 줄 인사말, 여행 탭은 한 줄 제목입니다. */
  titleHeight: number;
  /** 홈은 여행을 하나만 보여주므로 카드도 한 장입니다. */
  hasSingleCard?: boolean;
};

/** 여행 목록을 처음 불러오는 동안의 자리: 제목과 여행 카드 */
export function TripListSkeleton({
  titleHeight,
  hasSingleCard = false,
}: TripListSkeletonProps) {
  return (
    <LoadingScreen>
      <Skeleton style={[styles.title, { height: titleHeight }]} />
      <Skeleton style={styles.card} />
      {!hasSingleCard && <Skeleton style={styles.card} />}
    </LoadingScreen>
  );
}

const styles = StyleSheet.create({
  title: {
    width: '60%',
    marginBottom: Spacing.sm,
    borderRadius: Radius.sm,
  },
  card: { height: CARD_HEIGHT, borderRadius: Radius.lg },
});
