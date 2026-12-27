import { Search } from 'lucide-react-native';
import { StyleSheet, TextInput, View } from 'react-native';

import { PressableScale } from '@/components/pressable-scale';
import {
  Colors,
  FontFamily,
  FontSize,
  Radius,
  Shadow,
  Spacing,
} from '@/constants/theme';

type PlaceSearchBarProps = {
  value: string;
  onChangeText: (text: string) => void;
  onSubmit: () => void;
};

/** 지도 위에 띄우는 장소 검색창 (입력창 + 검색 버튼) */
export function PlaceSearchBar({
  value,
  onChangeText,
  onSubmit,
}: PlaceSearchBarProps) {
  return (
    <View style={styles.row}>
      <View style={styles.box}>
        <TextInput
          accessibilityLabel="장소 검색어"
          style={styles.input}
          value={value}
          placeholder="검색어를 입력해 주세요"
          placeholderTextColor={Colors.textHint}
          returnKeyType="search"
          onChangeText={onChangeText}
          onSubmitEditing={onSubmit}
        />
      </View>
      <PressableScale
        feedback="fade"
        accessibilityRole="button"
        accessibilityLabel="검색"
        onPress={onSubmit}
      >
        <View style={styles.button}>
          <Search size={FontSize.title} color={Colors.textSecondary} />
        </View>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  box: {
    flex: 1,
    height: 48,
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.stroke,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
  },
  input: {
    fontFamily: FontFamily.base,
    fontSize: FontSize.title,
    color: Colors.text,
  },
  button: {
    width: 45,
    height: 45,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
});
