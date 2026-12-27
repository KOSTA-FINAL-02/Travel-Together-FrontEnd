import { FileText, LogOut, ShieldCheck, UserX } from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { MyMenuItem } from '@/components/member/my-menu-item';
import { MyProfileCard } from '@/components/member/my-profile-card';
import { TermsSheet } from '@/components/member/terms-sheet';
import { MyReviewCard } from '@/components/place/my-review-card';
import { PRIVACY_POLICY_URL, SERVICE_TERMS } from '@/constants/terms';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import { useLoginGuard } from '@/hooks/use-login-guard';
import { useMyReviews } from '@/hooks/use-place';
import { useRefreshTripsOnFocus, useTrips } from '@/hooks/use-trip';

type MyPageContentProps = {
  memberId: number;
  nickname: string;
  onLogout: () => void;
};

/** 로그인한 사람의 마이페이지 본문: 프로필, 내가 쓴 후기 목록, 메뉴(차단·약관·로그아웃) */
export function MyPageContent({
  memberId,
  nickname,
  onLogout,
}: MyPageContentProps) {
  const {
    data: reviews,
    isPending,
    isError,
    error,
    refetch,
    isRefetching,
  } = useMyReviews();
  // 여행 수는 부가 정보라, 받는 중이거나 실패하면 '-'로 둡니다. (화면은 그대로 보입니다)
  const { data: trips } = useTrips();
  // 마이페이지 탭은 닫히지 않으므로, 다시 보일 때마다 받아 여행 수(다가오는·다녀온)를 맞춥니다.
  useRefreshTripsOnFocus();
  const insets = useSafeAreaInsets();
  const pushWithLogin = useLoginGuard();
  const [isTermsOpen, setIsTermsOpen] = useState(false);

  async function handlePressPrivacyPolicy() {
    try {
      await Linking.openURL(PRIVACY_POLICY_URL);
    } catch {
      Alert.alert(
        '개인정보처리방침을 열지 못했어요',
        '잠시 후 다시 시도해 주세요.',
      );
    }
  }

  return (
    <>
      <FlatList
        style={styles.list}
        data={reviews ?? []}
        keyExtractor={review => String(review.review_id)}
        contentContainerStyle={[
          styles.content,
          // 하단 탭 바에 마지막 요소가 가리지 않게 그만큼 더 스크롤합니다.
          { paddingBottom: Spacing.md + insets.bottom },
        ]}
        ListHeaderComponent={
          <View style={styles.header}>
            <MyProfileCard
              memberId={memberId}
              nickname={nickname}
              upcomingCount={
                trips?.filter(trip => trip.status === 'UPCOMING').length ?? null
              }
              completedCount={
                trips?.filter(trip => trip.status === 'COMPLETED').length ??
                null
              }
            />
            <AppText accessibilityRole="header" style={styles.sectionTitle}>
              내가 쓴 후기{reviews ? ` ${reviews.length}` : ''}
            </AppText>
          </View>
        }
        renderItem={({ item }) => (
          <MyReviewCard
            review={item}
            onPress={() =>
              pushWithLogin({
                pathname: '/places/[placeId]',
                params: { placeId: String(item.place_id) },
              })
            }
          />
        )}
        ListEmptyComponent={
          isPending ? (
            <ActivityIndicator color={Colors.main} />
          ) : isError ? (
            <View style={styles.message}>
              <AppText accessibilityRole="alert" style={styles.error}>
                {error.message}
              </AppText>
              <Button
                title={isRefetching ? '다시 불러오는 중…' : '다시 불러오기'}
                variant="secondary"
                disabled={isRefetching}
                onPress={() => void refetch()}
              />
            </View>
          ) : (
            <AppText style={styles.empty}>아직 쓴 후기가 없어요.</AppText>
          )
        }
        ListFooterComponent={
          <View style={styles.menu}>
            <MyMenuItem
              label="차단한 사용자"
              icon={<UserX size={20} color={Colors.textSecondary} />}
              onPress={() => pushWithLogin('/profile/blocks')}
            />
            <MyMenuItem
              label="이용약관"
              icon={<FileText size={20} color={Colors.textSecondary} />}
              onPress={() => setIsTermsOpen(true)}
            />
            <MyMenuItem
              label="개인정보처리방침"
              icon={<ShieldCheck size={20} color={Colors.textSecondary} />}
              onPress={() => void handlePressPrivacyPolicy()}
            />
            <MyMenuItem
              label="로그아웃"
              icon={<LogOut size={20} color={Colors.danger} />}
              isDanger
              onPress={onLogout}
            />
          </View>
        }
      />
      {isTermsOpen && (
        <TermsSheet
          terms={SERVICE_TERMS}
          onClose={() => setIsTermsOpen(false)}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.md, gap: Spacing.md },
  header: { gap: Spacing.md },
  sectionTitle: {
    fontSize: FontSize.title,
    fontWeight: '700',
    color: Colors.text,
  },
  menu: {
    marginTop: Spacing.sm,
    borderRadius: Radius.card,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  message: { alignItems: 'center', gap: Spacing.sm, padding: Spacing.md },
  error: { fontSize: FontSize.body, color: Colors.errorText },
  empty: {
    textAlign: 'center',
    padding: Spacing.lg,
    fontSize: FontSize.body,
    color: Colors.textSecondary,
  },
});
