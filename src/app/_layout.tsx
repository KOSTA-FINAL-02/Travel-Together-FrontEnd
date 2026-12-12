import { QueryClientProvider } from '@tanstack/react-query';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { queryClient } from '@/api/query-client';
import { Colors } from '@/constants/theme';
import { useAppStateFocus } from '@/hooks/use-app-state-focus';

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

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={theme}>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShadowVisible: false,
            headerTintColor: Colors.text,
            headerBackButtonDisplayMode: 'minimal',
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)/signup" options={{ title: '회원가입' }} />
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
            name="trips/[tripId]/course/edit"
            options={{ title: '일정 수정' }}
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
            name="trips/[tripId]/dates"
            options={{ title: '날짜 선택하기' }}
          />
          <Stack.Screen
            name="trips/[tripId]/votes"
            options={{ title: '투표' }}
          />
          <Stack.Screen
            name="places/[placeId]"
            options={{ title: '장소 상세' }}
          />
        </Stack>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
