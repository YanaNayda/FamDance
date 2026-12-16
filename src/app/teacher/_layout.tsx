// Часть преподавателя: вкладки + отметка посещаемости поверх них
import { Stack } from 'expo-router';

import { TeacherProvider } from '@/features/teacher/store';

export default function TeacherLayout() {
  return (
    <TeacherProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="attendance/[id]" />
      </Stack>
    </TeacherProvider>
  );
}
