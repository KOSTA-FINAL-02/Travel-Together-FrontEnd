import { StyleSheet } from 'react-native';

import { LoadingScreen } from '@/components/loading-screen';
import { Skeleton } from '@/components/skeleton';
import { Radius } from '@/constants/theme';

type ExpenseSkeletonProps = {
  /** 파란 요약 카드의 높이. 지출과 정산이 다릅니다. */
  summaryHeight: number;
  /** 위에 일차 칩 줄이 있으면 true */
  hasChips?: boolean;
};

/** 지출·정산을 처음 불러오는 동안의 자리: 일차 칩 줄, 요약 카드, 목록 카드 */
export function ExpenseSkeleton({
  summaryHeight,
  hasChips = false,
}: ExpenseSkeletonProps) {
  return (
    <LoadingScreen>
      {hasChips && <Skeleton style={styles.chips} />}
      <Skeleton style={{ height: summaryHeight }} />
      <Skeleton style={styles.list} />
      <Skeleton style={styles.list} />
    </LoadingScreen>
  );
}

const styles = StyleSheet.create({
  chips: { height: 48, borderRadius: Radius.md },
  list: { height: 140, borderRadius: Radius.md },
});
