import { TabSlot, type TabSlotProps, useTabTrigger } from 'expo-router/ui';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { TripTabPane } from '@/components/trip/trip-tab-pane';

type TripTabSlotProps = {
  /** 왼쪽부터의 탭 이름 */
  names: readonly [string, ...string[]];
};

/** 여행 안 탭의 내용. 탭을 고르면 두 화면이 이어져 탭 순서대로 넘어갑니다. */
export function TripTabSlot({ names }: TripTabSlotProps) {
  const { getTrigger } = useTabTrigger({ name: names[0] });
  const selectedIndex = names.findIndex(name => getTrigger(name)?.isFocused);
  const [visit, setVisit] = useState<{
    current: number;
    previous: number | null;
  }>({ current: selectedIndex, previous: null });
  if (visit.current !== selectedIndex) {
    setVisit({ current: selectedIndex, previous: visit.current });
  }

  const renderTab: TabSlotProps['renderFn'] = (
    descriptor,
    { isFocused, loaded },
  ) => {
    // 한 번도 열지 않은 탭은 그리지 않습니다.
    if (!loaded && !isFocused) return null;
    return (
      <TripTabPane
        index={names.indexOf(descriptor.route.name)}
        selectedIndex={selectedIndex}
        previousIndex={visit.previous}
      >
        {descriptor.render()}
      </TripTabPane>
    );
  };

  return (
    <TabSlot
      // 켜 두면 나가는 화면이 움직이기 전에 떼어집니다.
      detachInactiveScreens={false}
      style={styles.tabSlot}
      renderFn={renderTab}
    />
  );
}

const styles = StyleSheet.create({
  // TabSlot 은 기본으로 내용만큼 늘어납니다. 남은 높이 안에 가둬야
  // 탭 화면의 목록이 스크롤됩니다.
  tabSlot: { flexShrink: 1, flexBasis: 0, overflow: 'hidden' },
});
