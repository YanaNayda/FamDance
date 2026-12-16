// Часть преподавателя: вкладки + отметка посещаемости поверх них
import { Stack } from 'expo-router';

import { RoleGate } from '@/features/auth/role-gate';
import { TeacherProvider } from '@/features/teacher/store';

export default function TeacherLayout() {
  return (
    <RoleGate role="teacher">
    <TeacherProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="attendance/[id]" />
      </Stack>
    </TeacherProvider>
    </RoleGate>
  );
}
