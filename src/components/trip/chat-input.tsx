import { SendHorizontal } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { PressableScale } from '@/components/pressable-scale';
import {
  Colors,
  FontFamily,
  FontSize,
  Radius,
  Spacing,
} from '@/constants/theme';

type ChatInputProps = Pick<
  TextInputProps,
  'placeholder' | 'keyboardType' | 'maxLength'
> & {
  onSubmit: (value: string) => void;
};

export function ChatInput({ onSubmit, ...props }: ChatInputProps) {
  const [value, setValue] = useState('');
  const canSubmit = value.trim().length > 0;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit(value.trim());
    setValue('');
  };

  return (
    <View style={styles.container}>
      <TextInput
        {...props}
        accessibilityLabel={props.placeholder}
        placeholderTextColor={Colors.textSecondary}
        // iOS 숫자 키보드에 returnKeyType 을 주면 키보드 위에 Send 버튼이
        // 따로 생깁니다. 보내기 아이콘이 있으므로 지정하지 않습니다.
        returnKeyType={props.keyboardType === 'number-pad' ? undefined : 'send'}
        submitBehavior="submit"
        value={value}
        onChangeText={setValue}
        onSubmitEditing={handleSubmit}
        style={styles.input}
      />
      <PressableScale
        feedback="fade"
        accessibilityRole="button"
        accessibilityLabel="보내기"
        accessibilityState={{ disabled: !canSubmit }}
        disabled={!canSubmit}
        hitSlop={Spacing.sm}
        onPress={handleSubmit}
      >
        <SendHorizontal
          size={20}
          color={canSubmit ? Colors.main : Colors.border}
        />
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
  },
  input: {
    flex: 1,
    paddingVertical: Spacing.sm,
    fontFamily: FontFamily.base,
    fontSize: FontSize.title,
    color: Colors.text,
  },
});
