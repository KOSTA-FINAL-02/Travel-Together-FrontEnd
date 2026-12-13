import { ChevronLeft } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { ChoiceChip } from '@/components/trip/choice-chip';
import { REGIONS } from '@/constants/regions';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import type { Destination } from '@/types/trip';

type RegionPickerProps = {
  onSelect: (destination: Destination) => void;
};

/** 시·도를 고르면 그 시·도의 시·군·구를 보여 줍니다. */
export function RegionPicker({ onSelect }: RegionPickerProps) {
  const [sido, setSido] = useState<string | null>(null);
  const region = REGIONS.find(item => item.sido === sido);

  const handleSidoPress = (name: string, sigunguCount: number) => {
    if (sigunguCount === 0) onSelect({ sido: name, sigungu: null });
    else setSido(name);
  };

  return (
    <View style={styles.container}>
      {region ? (
        <Pressable
          accessibilityRole="button"
          hitSlop={Spacing.sm}
          onPress={() => setSido(null)}
          style={styles.back}
        >
          <ChevronLeft size={16} color={Colors.textSecondary} />
          <AppText style={styles.title}>
            {region.sido} · 시·도 다시 고르기
          </AppText>
        </Pressable>
      ) : (
        <AppText style={styles.title}>시·도를 골라 주세요</AppText>
      )}
      {/* key 를 바꿔, 시·도를 고르면 목록이 맨 위부터 보이게 합니다. */}
      <ScrollView
        key={sido ?? 'sido'}
        style={styles.list}
        contentContainerStyle={styles.chips}
      >
        {region
          ? region.sigungu.map(name => (
              <ChoiceChip
                key={name}
                label={name}
                onPress={() => onSelect({ sido: region.sido, sigungu: name })}
              />
            ))
          : REGIONS.map(item => (
              <ChoiceChip
                key={item.sido}
                label={item.sido}
                onPress={() => handleSidoPress(item.sido, item.sigungu.length)}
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
