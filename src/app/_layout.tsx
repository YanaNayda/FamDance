// Корневая навигация. Каждая роль — своя папка: /admin (Яна), /teacher, /student (коллеги).
// I18nProvider — язык для всего приложения (все роли). Для иврита разворачиваем раскладку справа налево.
// Когда будет вход через Supabase, обернуть экраны в <Stack.Protected guard={role === '...'}>.
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { I18nProvider, useI18n } from '@/i18n';

SplashScreen.preventAutoHideAsync();

function Direction({ children }: { children: ReactNode }) {
  const { isRTL } = useI18n();
  return <View style={{ flex: 1, direction: isRTL ? 'rtl' : 'ltr' }}>{children}</View>;
}

export default function RootLayout() {
  return (
    <ThemeProvider value={DefaultTheme}>
      <AnimatedSplashOverlay />
      <I18nProvider>
        <Direction>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="admin" />
            <Stack.Screen name="student" />
            <Stack.Screen name="teacher" />
          </Stack>
        </Direction>
      </I18nProvider>
    </ThemeProvider>
  );
}
