import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { DefaultTheme, SplashScreen, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';

import { queryClient } from '@/api/query-client';
import { AnimatedSplash } from '@/components/animated-splash';
import { PlaceDetailSheet } from '@/components/place/place-detail-sheet';
import { ASSISTANT_NAME } from '@/constants/assistant';
import { Colors, FontFamily } from '@/constants/theme';
import { useAppStateFocus } from '@/hooks/use-app-state-focus';
import { usePushNotification } from '@/hooks/use-push-notification';
import { useStoresHydrated } from '@/hooks/use-stores-hydrated';
import { useAuthStore } from '@/stores/auth-store';

SplashScreen.preventAutoHideAsync();

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: Colors.main,
    background: Colors.background,
    card: Colors.surface,
    text: Colors.text,
  },
};

export default function RootLayout() {
  useAppStateFocus();
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);
  const isReducedMotion = useReducedMotion();
  const [isFontLoaded, fontError] = useFonts({
    [FontFamily.base]: require('@/assets/fonts/PretendardVariable.ttf'),
  });
  // 폰트를 못 불러와도 기본 글꼴로 앱은 열립니다.
  // 저장된 로그인 정보를 읽은 뒤에 화면을 보여줍니다.
  const isHydrated = useStoresHydrated();
  const isReady = (isFontLoaded || fontError !== null) && isHydrated;
  usePushNotification(isReady);

  useEffect(() => {
    if (isReady) SplashScreen.hide();
  }, [isReady]);

  if (!isReady) return null;

  return (
    // 드래그 같은 제스처가 동작하려면 앱 전체를 감싸야 합니다.
    <GestureHandlerRootView style={styles.root}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={theme}>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              // 배경색을 지정하지 않으면 iOS 26 에서 헤더가 투명해져,
              // 화면 내용이 헤더와 상태 표시줄 뒤에 깔립니다.
              headerStyle: { backgroundColor: Colors.surface },
              headerShadowVisible: false,
              headerTintColor: Colors.text,
              headerTitleStyle: { fontFamily: FontFamily.base },
              headerBackButtonDisplayMode: 'minimal',
              // 새 화면은 오른쪽에서 밀려 들어오고 뒤로 가면 되돌아갑니다. 아이폰은 이 값이면 시스템 기본 전환을 씁니다.
              animation: isReducedMotion ? 'fade' : 'ios_from_right',
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="(auth)/login"
              options={{
                headerShown: false,
                // 보던 화면 위에 잠깐 열렸다 닫히는 화면이라 아래에서 올라옵니다.
                animation: isReducedMotion ? 'fade' : 'slide_from_bottom',
              }}
            />
            <Stack.Screen
              name="(auth)/signup"
              options={{ headerShown: false }}
            />
            {/* 초대 링크는 로그인 전에도 열고, 화면 안에서 로그인을 안내합니다. */}
            <Stack.Screen name="invite/[code]" options={{ title: '초대' }} />
            {/* 지도에서 연 장소 정보는 로그인 없이 볼 수 있습니다. */}
            <Stack.Screen
              name="places/[placeId]"
              options={{ title: '장소 상세', headerShown: false }}
            />
            {/* 둘러보기는 로그인 없이, 나머지 화면은 로그인 뒤에만 열립니다. */}
            <Stack.Protected guard={isLoggedIn}>
              <Stack.Screen
                name="profile/edit"
                options={{ title: '회원정보 수정' }}
              />
              <Stack.Screen
                name="profile/password"
                options={{ title: '비밀번호 변경' }}
              />
              <Stack.Screen
                name="profile/blocks"
                options={{ title: '차단한 사용자' }}
              />
              <Stack.Screen
                name="trips/new"
                options={{ title: '새로운 여행 시작하기' }}
              />
              <Stack.Screen
                name="trips/[tripId]/chatbot"
                options={{ title: ASSISTANT_NAME }}
              />
              <Stack.Screen
                name="trips/[tripId]/course/add"
                options={{ title: '일정 추가' }}
              />
              <Stack.Screen
                name="trips/[tripId]/expenses/new"
                options={{ title: '지출 등록' }}
              />
              <Stack.Screen
                name="trips/[tripId]/expenses/settle"
                options={{ title: '정산' }}
              />
              <Stack.Screen
                name="trips/[tripId]/created"
                options={{
                  title: '생성 완료',
                  headerBackVisible: false,
                  gestureEnabled: false,
                }}
              />
              <Stack.Screen
                name="trips/[tripId]/dates"
                options={{ title: '날짜 선택하기' }}
              />
              <Stack.Screen
                name="trips/[tripId]/votes"
                options={{ title: '투표' }}
              />
            </Stack.Protected>
          </Stack>
          {/* 화면의 헤더와 탭까지 덮어야 해서 화면들 바깥에 둡니다. */}
          <PlaceDetailSheet />
          {/* 앱을 켤 때 한 번, 모든 화면을 덮고 나왔다가 사라집니다. */}
          <AnimatedSplash />
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
