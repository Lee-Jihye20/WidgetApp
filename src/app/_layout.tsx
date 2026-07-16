import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthProvider } from '@/store/auth';
import { refreshWidget } from '@/store/memos';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    refreshWidget();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <AnimatedSplashOverlay />
          {/* The back button label falls back to the previous route's name, which
              would read "index" coming from the header-less home screen. */}
          <Stack screenOptions={{ headerBackTitle: '戻る' }}>
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="memo/add" options={{ title: 'メモの追加' }} />
            <Stack.Screen name="memo/list" options={{ title: 'メモの確認' }} />
            <Stack.Screen name="auth" options={{ title: 'ログイン・登録' }} />
            <Stack.Screen name="profile" options={{ title: 'プロフィール' }} />
          </Stack>
        </ThemeProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
