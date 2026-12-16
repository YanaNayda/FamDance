import { colors, fonts } from '../theme/tokens';

export const tabScreenOptions = {
  headerShown: false,
  tabBarActiveTintColor: colors.primary,
  tabBarInactiveTintColor: colors.muted,
  tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11 },
  tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
} as const;
