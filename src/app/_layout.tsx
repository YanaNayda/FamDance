// Корневая навигация. Каждая роль — своя папка: /admin (Яна), /teacher, /student (коллеги).
// Когда будет вход через Supabase, обернуть экраны в <Stack.Protected guard={role === '...'}>.
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

import { AnimatedSplashOverlay } from '@/components/animated-icon';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <ThemeProvider value={DefaultTheme}>
      <AnimatedSplashOverlay />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="admin" />
      </Stack>
    </ThemeProvider>
  );
}
