// Часть ученицы: вкладки + карточка занятия поверх них
import { Stack } from 'expo-router';

import { StudentProvider } from '@/features/student/store';

export default function StudentLayout() {
  return (
    <StudentProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="class/[id]" options={{ presentation: 'modal' }} />
      </Stack>
    </StudentProvider>
  );
}
