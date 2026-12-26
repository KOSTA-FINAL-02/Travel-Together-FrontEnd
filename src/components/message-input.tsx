import { Send } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { PressableScale } from '@/components/pressable-scale';
import {
  Colors,
  FontFamily,
  FontSize,
  Radius,
  Spacing,
} from '@/constants/theme';

type MessageInputProps = {
  placeholder: string;
  maxLength?: number;
  /** true 면 보낼 수 없습니다. 입력한 글은 남겨 둡니다. */
  isDisabled?: boolean;
  /** false 를 돌려주면 보내지 못한 것으로 보고, 입력한 내용을 지우지 않습니다. */
  onSubmit: (text: string) => boolean | void;
};

/** 글과 보내기 버튼 한 줄. 모임 채팅과 챗봇이 함께 씁니다. */
export function MessageInput({
  placeholder,
  maxLength,
  isDisabled = false,
  onSubmit,
}: MessageInputProps) {
  const [text, setText] = useState('');
  const canSubmit = !isDisabled && text.trim().length > 0;

  const handleSubmit = () => {
    if (!canSubmit) return;
    if (onSubmit(text.trim()) !== false) setText('');
  };

  return (
    <View style={styles.container}>
      <TextInput
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={Colors.textHint}
        returnKeyType="send"
        submitBehavior="submit"
        maxLength={maxLength}
        value={text}
        onChangeText={setText}
        onSubmitEditing={handleSubmit}
        style={styles.input}
      />
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="보내기"
        accessibilityState={{ disabled: !canSubmit }}
        disabled={!canSubmit}
        onPress={handleSubmit}
        feedback="fade"
        style={styles.send}
      >
        <Send size={16} color={Colors.surface} />
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  input: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.stroke,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    fontFamily: FontFamily.base,
    fontSize: FontSize.title,
    color: Colors.text,
  },
  send: {
    width: 45,
    height: 45,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
    backgroundColor: Colors.main,
  },
});
