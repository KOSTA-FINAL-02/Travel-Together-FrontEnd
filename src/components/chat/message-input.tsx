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

const PLACEHOLDER = '메시지를 입력해주세요';

type MessageInputProps = {
  /** 보냈으면 true 를 돌려줍니다. false 면 입력한 내용을 지우지 않고 남겨 둡니다. */
  onSubmit: (text: string) => boolean;
};

export function MessageInput({ onSubmit }: MessageInputProps) {
  const [text, setText] = useState('');
  const canSubmit = text.trim().length > 0;

  const handleSubmit = () => {
    if (!canSubmit) return;
    if (onSubmit(text.trim())) setText('');
  };

  return (
    <View style={styles.container}>
      <TextInput
        accessibilityLabel={PLACEHOLDER}
        placeholder={PLACEHOLDER}
        placeholderTextColor={Colors.textHint}
        returnKeyType="send"
        submitBehavior="submit"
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
