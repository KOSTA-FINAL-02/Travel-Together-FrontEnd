import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';

const PROFILE = require('@/assets/images/assistant/profile.png');
const AVATAR_SIZE = 35;

/** AI 비서의 프로필. 옆이나 버튼에 이름이 있어 스크린 리더는 읽지 않습니다. */
export function AssistantAvatar() {
  return <Image accessible={false} source={PROFILE} style={styles.avatar} />;
}

const styles = StyleSheet.create({
  avatar: { width: AVATAR_SIZE, height: AVATAR_SIZE },
});
