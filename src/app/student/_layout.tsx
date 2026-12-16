// Часть ученицы: вкладки + карточка занятия поверх них
import { Stack } from 'expo-router';

import { RoleGate } from '@/features/auth/role-gate';
import { StudentProvider } from '@/features/student/store';

export default function StudentLayout() {
  return (
    <RoleGate role="student">
    <StudentProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="class/[id]" options={{ presentation: 'modal' }} />
      </Stack>
    </StudentProvider>
    </RoleGate>
  );
}
