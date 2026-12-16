import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { LanguagePicker } from '../components/LanguagePicker';
import { Button, Card, Screen, Text } from '../components/ui';
import { useAuth } from '../lib/auth';
import { colors, space } from '../theme/tokens';

/** Figma S11 Profile (shared by all roles). */
export function ProfileScreen() {
  const { t } = useTranslation();
  const { profile, signOut } = useAuth();
  return (
    <Screen title={t('profile.title')}>
      <Card>
        <Text variant="headline">{profile?.fullName}</Text>
        <Text color={colors.muted}>{profile?.phone}</Text>
        <Text variant="overline" color={colors.muted} style={{ marginTop: space.sm }}>{profile?.role.toUpperCase()}</Text>
      </Card>
      <Text variant="headline" style={{ marginVertical: space.sm }}>{t('profile.language')}</Text>
      <LanguagePicker />
      <Button
        kind="ghost"
        title={t('profile.logout')}
        onPress={async () => {
          await signOut();
          router.replace('/auth/login');
        }}
      />
    </Screen>
  );
}
