import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Spacing } from '@/constants/theme';

/** 버튼(Button, sm)의 최소 높이와 같습니다. 버튼이 없는 제목 줄도 같은 높이가 됩니다. */
const HEADER_ROW_HEIGHT = 40;

type PanelHeaderProps = {
  title: string;
  /** 오른쪽에 둘 버튼들. 없으면 제목만 보입니다. */
  children?: ReactNode;
};

/**
 * 코스 탭 시트의 제목 줄(예: "1일차 [일정 추가]", "북마크 [장소 추가]"). 이 줄을 끌어 시트를 접고 폅니다.
 * 목록 밖에 두어 목록을 스크롤해도 고정되고, 일차·북마크 화면이 같은 높이를 갖습니다.
 * 아래 목록이 더 보이도록 위아래 여백을 작게 둡니다. 버튼은 size="sm" 을 씁니다.
 */
export function PanelHeader({ title, children }: PanelHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <AppText accessibilityRole="header" style={styles.title}>
          {title}
        </AppText>
        {children !== undefined && (
          <View style={styles.actions}>{children}</View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  row: {
    minHeight: HEADER_ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
  actions: { flexDirection: 'row', gap: Spacing.sm },
});
