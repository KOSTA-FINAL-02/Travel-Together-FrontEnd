import { StyleSheet, View } from 'react-native';

import { Colors } from '@/constants/theme';

/** 창 아래로 더 칠하는 높이. 키보드 모서리의 둥근 부분보다 넉넉히 둡니다. */
const KEYBOARD_FILL_HEIGHT = 48;

/**
 * 하단 창 안에 넣으면, 키보드의 둥근 윗모서리 뒤로 어두운 배경이 비치지 않게 창 아래를 더 칠합니다.
 * 키보드가 없을 때는 화면 밖이라 보이지 않습니다.
 */
export function KeyboardFill() {
  return <View style={styles.fill} />;
}

const styles = StyleSheet.create({
  fill: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    height: KEYBOARD_FILL_HEIGHT,
    backgroundColor: Colors.surface,
  },
});
