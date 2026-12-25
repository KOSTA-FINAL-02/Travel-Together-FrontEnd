import { StyleSheet, View } from 'react-native';

import { Colors } from '@/constants/theme';

type MemberDotProps = {
  color: string;
  size: number;
};

/** 구성원을 나타내는 작은 색 점. 색칠한 칸 위에서도 보이게 흰 테두리를 둡니다. */
export function MemberDot({ color, size }: MemberDotProps) {
  return (
    <View
      style={[
        styles.dot,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  dot: { borderWidth: 1, borderColor: Colors.surface },
});
