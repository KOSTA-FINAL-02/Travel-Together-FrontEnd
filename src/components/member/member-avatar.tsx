import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { AvatarColors, Colors, FontSize } from '@/constants/theme';

type MemberAvatarProps = {
  memberId: number;
  nickname: string;
  /** 기본값은 피그마 구성원 목록의 프로필 크기입니다. */
  size?: number;
};

/** 프로필 이미지가 없는 회원의 아바타. 회원마다 정해진 배경색에 닉네임 첫 글자를 보여줍니다. */
export function MemberAvatar({
  memberId,
  nickname,
  size = 34,
}: MemberAvatarProps) {
  const backgroundColor = AvatarColors[memberId % AvatarColors.length];
  const initial = [...nickname][0] ?? '';

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2, backgroundColor },
      ]}
    >
      <AppText style={styles.initial}>{initial}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: FontSize.md, fontWeight: '700', color: Colors.surface },
});
