import { Send } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import {
  Colors,
  FontFamily,
  FontSize,
  Radius,
  Spacing,
} from '@/constants/theme';

const PLACEHOLDER = '궁금한 것을 물어보세요';
/** 서버가 받는 질문의 최대 길이 */
const MAX_QUESTION_LENGTH = 1000;

type QuestionInputProps = {
  onSubmit: (question: string) => void;
  /** 답을 기다리는 동안에는 보낼 수 없습니다. 입력한 글은 남겨 둡니다. */
  isDisabled: boolean;
};

export function QuestionInput({ onSubmit, isDisabled }: QuestionInputProps) {
  const [text, setText] = useState('');
  const canSubmit = !isDisabled && text.trim().length > 0;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit(text.trim());
    setText('');
  };

  return (
    <View style={styles.container}>
      <TextInput
        accessibilityLabel={PLACEHOLDER}
        placeholder={PLACEHOLDER}
        placeholderTextColor={Colors.textHint}
        returnKeyType="send"
        submitBehavior="submit"
        maxLength={MAX_QUESTION_LENGTH}
        value={text}
        onChangeText={setText}
        onSubmitEditing={handleSubmit}
        style={styles.input}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="보내기"
        accessibilityState={{ disabled: !canSubmit }}
        disabled={!canSubmit}
        onPress={handleSubmit}
      >
        {({ pressed }) => (
          <View style={[styles.send, pressed && styles.pressed]}>
            <Send size={16} color={Colors.surface} />
          </View>
        )}
      </Pressable>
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
  pressed: { opacity: 0.6 },
});
