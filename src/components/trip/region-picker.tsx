import { ChevronLeft } from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { ChoiceChip } from '@/components/trip/choice-chip';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useRegions } from '@/hooks/use-place';
import type { GetRegionResponse } from '@/types/place';
import type { Destination } from '@/types/trip';

type RegionPickerProps = {
  onSelect: (destination: Destination) => void;
};

/** 시·도를 고르면 그 시·도의 시·군·구를 보여 줍니다. */
export function RegionPicker({ onSelect }: RegionPickerProps) {
  const [groupName, setGroupName] = useState<string | null>(null);
  const { data: regions, isPending, isError, refetch } = useRegions();

  if (isPending) return <ActivityIndicator color={Colors.textSecondary} />;

  if (isError) {
    return (
      <View style={styles.container}>
        <AppText style={styles.title}>지역을 불러오지 못했어요.</AppText>
        <Button
          title="다시 시도"
          variant="secondary"
          onPress={() => refetch()}
        />
      </View>
    );
  }

  if (regions.length === 0) {
    return <AppText style={styles.title}>고를 수 있는 지역이 없어요.</AppText>;
  }

  const groupNames = [
    ...new Set(regions.map(region => region.region_group_name)),
  ];
  const groupRegions = regions.filter(
    region => region.region_group_name === groupName,
  );

  const handleSelect = (region: GetRegionResponse) => {
    onSelect({
      regionId: region.region_id,
      groupName: region.region_group_name,
      regionName: region.region_name,
    });
  };

  const handleGroupPress = (name: string) => {
    const [first, ...rest] = regions.filter(
      region => region.region_group_name === name,
    );
    // 세종처럼 시·도 이름과 같은 지역 하나뿐이면 바로 고릅니다.
    if (rest.length === 0 && first.region_name === name) handleSelect(first);
    else setGroupName(name);
  };

  return (
    <View style={styles.container}>
      {groupName ? (
        <Pressable
          accessibilityRole="button"
          hitSlop={Spacing.sm}
          onPress={() => setGroupName(null)}
          style={styles.back}
        >
          <ChevronLeft size={16} color={Colors.textSecondary} />
          <AppText style={styles.title}>
            {groupName} · 시·도 다시 고르기
          </AppText>
        </Pressable>
      ) : (
        <AppText style={styles.title}>시·도를 골라 주세요</AppText>
      )}
      {/* key 를 바꿔, 시·도를 고르면 목록이 맨 위부터 보이게 합니다. */}
      <ScrollView
        key={groupName ?? 'group'}
        style={styles.list}
        contentContainerStyle={styles.chips}
      >
        {groupName
          ? groupRegions.map(region => (
              <ChoiceChip
                key={region.region_id}
                label={region.region_name}
                onPress={() => handleSelect(region)}
              />
            ))
          : groupNames.map(name => (
              <ChoiceChip
                key={name}
                label={name}
                onPress={() => handleGroupPress(name)}
              />
            ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.sm },
  back: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  title: { fontSize: FontSize.sm, color: Colors.textSecondary },
  list: { maxHeight: 220 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
});
