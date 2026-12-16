import { Stack } from 'expo-router/stack';
import { RoleGuard } from '../../components/RoleGuard';
import { colors } from '../../theme/tokens';

export default function StudentLayout() {
  return (
    <RoleGuard role="student">
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="class/[id]" options={{ presentation: 'modal' }} />
      </Stack>
    </RoleGuard>
  );
}
