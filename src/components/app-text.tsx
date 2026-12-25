import { StyleSheet, Text, type TextProps } from 'react-native';

import { FontFamily } from '@/constants/theme';

/** 앱의 모든 글자에 씁니다. react-native 의 Text 대신 사용합니다. */
export function AppText({ style, ...props }: TextProps) {
  return <Text {...props} style={[styles.text, style]} />;
}

const styles = StyleSheet.create({
  text: { fontFamily: FontFamily.base },
});
