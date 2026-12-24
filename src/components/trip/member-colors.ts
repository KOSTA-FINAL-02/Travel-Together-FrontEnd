import { AvatarColors } from '@/constants/theme';

/**
 * 구성원마다 점 색을 정합니다. 프로필과 같은 색을 먼저 쓰고,
 * 이미 다른 구성원이 쓰는 색이면 남은 색을 줍니다. (색보다 구성원이 많으면 겹칩니다)
 */
export function getMemberColors(memberIds: number[]) {
  const colors: Record<number, string> = {};
  const used = new Set<string>();
  [...new Set(memberIds)]
    .sort((a, b) => a - b)
    .forEach(memberId => {
      const own = AvatarColors[memberId % AvatarColors.length];
      const color = used.has(own)
        ? (AvatarColors.find(item => !used.has(item)) ?? own)
        : own;
      used.add(color);
      colors[memberId] = color;
    });
  return colors;
}
