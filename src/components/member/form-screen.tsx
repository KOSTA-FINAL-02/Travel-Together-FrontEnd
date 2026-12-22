import { useHeaderHeight } from 'expo-router/react-navigation';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Spacing } from '@/constants/theme';

type FormScreenProps = {
  children: ReactNode;
};

/** 헤더 아래의 입력 화면 틀. 키보드가 올라와도 아래 버튼까지 스크롤됩니다. */
export function FormScreen({ children }: FormScreenProps) {
  const headerHeight = useHeaderHeight();

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.avoiding}
        behavior="padding"
        keyboardVerticalOffset={headerHeight}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  avoiding: { flex: 1 },
  content: { flexGrow: 1, padding: Spacing.md },
});
