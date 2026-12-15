import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { DefaultTheme, SplashScreen, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { queryClient } from '@/api/query-client';
import { Colors, FontFamily } from '@/constants/theme';
import { useAppStateFocus } from '@/hooks/use-app-state-focus';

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
  const [isFontLoaded, fontError] = useFonts({
    [FontFamily.base]: require('@/assets/fonts/PretendardVariable.ttf'),
  });
  // 폰트를 못 불러와도 기본 글꼴로 앱은 열립니다.
  const isReady = isFontLoaded || fontError !== null;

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
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="(auth)/login"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="(auth)/signup"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="profile/edit"
              options={{ title: '회원정보 수정' }}
            />
            <Stack.Screen
              name="trips/new"
              options={{ title: '새 여행 만들기' }}
            />
            <Stack.Screen name="invite/[code]" options={{ title: '초대' }} />
            <Stack.Screen
              name="trips/[tripId]/chatbot"
              options={{ title: 'AI 비서' }}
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
              options={{ title: '정산하기' }}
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
            <Stack.Screen
              name="places/[placeId]"
              options={{ title: '장소 상세', headerShown: false }}
            />
          </Stack>
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
