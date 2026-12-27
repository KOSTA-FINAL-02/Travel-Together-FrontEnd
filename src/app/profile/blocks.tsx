import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { LoadingScreen } from '@/components/loading-screen';
import { MemberAvatar } from '@/components/member-avatar';
import { Skeleton } from '@/components/skeleton';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { useBlocks, useConfirmUnblock } from '@/hooks/use-block';

/** 내가 차단한 사용자를 보고 해제하는 화면 */
export default function BlocksScreen() {
  const insets = useSafeAreaInsets();
  const { data, isPending, error, refetch, isRefetching } = useBlocks();
  const confirmUnblock = useConfirmUnblock();

  if (isPending) {
    return (
      <LoadingScreen>
        <Skeleton style={styles.loadingItem} />
        <Skeleton style={styles.loadingItem} />
        <Skeleton style={styles.loadingItem} />
      </LoadingScreen>
    );
  }
  if (data === undefined) {
    return (
      <View style={styles.center}>
        <AppText accessibilityRole="alert" style={styles.message}>
          {error?.message}
        </AppText>
        <Button
          title={isRefetching ? '다시 불러오는 중…' : '다시 불러오기'}
          variant="outline"
          disabled={isRefetching}
          onPress={() => void refetch()}
        />
      </View>
    );
  }
  if (data.length === 0) {
    return (
      <View style={styles.center}>
        <AppText style={styles.message}>차단한 사용자가 없어요.</AppText>
      </View>
    );
  }
  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + Spacing.md },
      ]}
      data={data}
      keyExtractor={block => String(block.member_id)}
      renderItem={({ item }) => (
        <View style={styles.item}>
          <MemberAvatar memberId={item.member_id} nickname={item.nickname} />
          <AppText style={styles.name}>{item.nickname}</AppText>
          <Button
            title="차단 해제"
            variant="outline"
            size="sm"
            accessibilityLabel={`${item.nickname}님 차단 해제`}
            onPress={() =>
              confirmUnblock({
                memberId: item.member_id,
                nickname: item.nickname,
              })
            }
          />
        </View>
      )}
    />
  );
}

const ITEM_HEIGHT = 64;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.md, gap: Spacing.sm },
  item: {
    minHeight: ITEM_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + Spacing.xs,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.card,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  name: {
    flex: 1,
    fontSize: FontSize.title,
    fontWeight: '600',
    color: Colors.text,
  },
  loadingItem: { height: ITEM_HEIGHT },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    backgroundColor: Colors.background,
  },
  message: {
    textAlign: 'center',
    fontSize: FontSize.body,
    color: Colors.textSecondary,
  },
});
