import { Image } from 'expo-image';

const PROFILE = require('@/assets/images/assistant/profile.png');
const AVATAR_SIZE = 35;

type AssistantAvatarProps = {
  /** 지름(px) */
  size?: number;
};

/** AI 비서의 프로필. 옆이나 버튼에 이름이 있어 스크린 리더는 읽지 않습니다. */
export function AssistantAvatar({ size = AVATAR_SIZE }: AssistantAvatarProps) {
  return (
    <Image
      accessible={false}
      source={PROFILE}
      style={{ width: size, height: size }}
    />
  );
}
