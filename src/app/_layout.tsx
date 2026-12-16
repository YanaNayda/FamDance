// Корневая навигация. Каждая роль — своя папка: /admin (Яна), /teacher и /student (Амит).
// Вход и регистрация (dorav32): /login, /onboarding, /reset-password, /confirm-email.
// AuthProvider — сессия и роль из базы; I18nProvider — язык для всего приложения (иврит → справа налево).
import '@/features/auth/i18n';

import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { syncAuthLanguage } from '@/features/auth/i18n';
import { I18nProvider, useI18n } from '@/i18n';
import { AuthProvider } from '@/lib/auth';

SplashScreen.preventAutoHideAsync();

function Direction({ children }: { children: ReactNode }) {
  const { isRTL, lang } = useI18n();
  useEffect(() => syncAuthLanguage(lang), [lang]);
  return <View style={{ flex: 1, direction: isRTL ? 'rtl' : 'ltr' }}>{children}</View>;
}

export default function RootLayout() {
  return (
    <ThemeProvider value={DefaultTheme}>
      <AnimatedSplashOverlay />
      <I18nProvider>
        <AuthProvider>
          <Direction>
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="login" />
              <Stack.Screen name="onboarding" />
              <Stack.Screen name="admin" />
              <Stack.Screen name="student" />
              <Stack.Screen name="teacher" />
            </Stack>
          </Direction>
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
