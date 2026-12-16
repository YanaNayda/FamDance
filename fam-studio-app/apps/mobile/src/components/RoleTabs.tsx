import { Redirect, Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';
import { Loading, Screen } from './ui';
import { needsOnboarding, useAuth, type Role } from '@/lib/auth';
import { colors } from '@/lib/theme';

/** Tab layout that only opens for the given roles. */
export function RoleTabs({ roles, tabs }: { roles: Role[]; tabs: { name: string; titleKey: string; icon: string }[] }) {
  const { t } = useTranslation();
  const { session, profile, loading } = useAuth();
  if (loading || (session && !profile)) return <Screen><Loading /></Screen>;
  if (!session || !profile) return <Redirect href="/login" />;
  if (needsOnboarding(profile)) return <Redirect href="/onboarding" />;
  if (!roles.includes(profile.role)) return <Redirect href="/" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface },
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.titleKey),
            tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>{tab.icon}</Text>,
          }}
        />
      ))}
    </Tabs>
  );
}
