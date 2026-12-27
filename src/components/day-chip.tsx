import { StyleSheet } from 'react-native';

import { AppText } from '@/components/app-text';
import { PressableScale } from '@/components/pressable-scale';
import { Colors, FontSize, Radius, Shadow } from '@/constants/theme';

/**
 * 칩 크기. 피그마(68×45)보다 조금 크게, 크기를 고정하기 전 일차 칩
 * (여백 16·8 + 두 줄 글자)과 비슷하게 맞췄습니다. 북마크 칩도 같은 크기입니다.
 */
export const DAY_CHIP_WIDTH = 72;
export const DAY_CHIP_HEIGHT = 48;
/**
 * 칩 글자의 최대 확대 배율. 칩 크기가 고정이라 시스템 글자 크기를 그대로
 * 따르면 두 줄이 칩 밖으로 넘칩니다. 칩을 늘리지 않는 이유는 코스 화면의
 * 지도 위 여백(CHIP_ROW_HEIGHT)이 칩 높이로 계산되기 때문입니다.
 */
const CHIP_MAX_FONT_SCALE = 1.2;

type DayChipProps = {
  label: string;
  /** 날짜 (예: 12.18). 없으면 라벨만 보입니다. */
  subLabel?: string | null;
  isSelected: boolean;
  /** true 면 선택하지 않았을 때 회색으로 보입니다. (지출 등록) */
  isMuted?: boolean;
  onPress: () => void;
};

/** 일차를 고르는 칩 하나. 코스와 지출 화면이 함께 씁니다. */
export function DayChip({
  label,
  subLabel = null,
  isSelected,
  isMuted = false,
  onPress,
}: DayChipProps) {
  return (
    <PressableScale
      accessibilityRole="tab"
      accessibilityState={{ selected: isSelected }}
      onPress={onPress}
      style={[
        styles.chip,
        isMuted && styles.mutedChip,
        isSelected && styles.selectedChip,
      ]}
    >
      <AppText
        maxFontSizeMultiplier={CHIP_MAX_FONT_SCALE}
        style={[
          styles.label,
          isMuted && styles.mutedLabel,
          isSelected && styles.selectedText,
        ]}
      >
        {label}
      </AppText>
      {subLabel !== null && (
        <AppText
          maxFontSizeMultiplier={CHIP_MAX_FONT_SCALE}
          style={[styles.subLabel, isSelected && styles.selectedText]}
        >
          {subLabel}
        </AppText>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    width: DAY_CHIP_WIDTH,
    height: DAY_CHIP_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  mutedChip: { backgroundColor: Colors.borderLight, boxShadow: undefined },
  selectedChip: { backgroundColor: Colors.main },
  label: { fontSize: FontSize.md, fontWeight: '600', color: Colors.text },
  mutedLabel: { color: Colors.textSecondary },
  subLabel: { fontSize: FontSize.xs, color: Colors.textSecondary },
  selectedText: { color: Colors.surface },
});
