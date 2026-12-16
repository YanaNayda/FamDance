import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Input, Screen, Text } from '../../components/ui';
import { colors } from '../../theme/tokens';

/** Figma S03 Create profile: name, phone, email, date of birth (spec §2). */
export default function CreateProfile() {
  const { t } = useTranslation();
  const [form, setForm] = useState({ fullName: '', email: '', birthDate: '' });
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  // TODO(phase 0): insert into `profiles` via Supabase, then continue.
  return (
    <Screen title={t('auth.createProfile')}>
      <Text variant="caption" color={colors.muted}>{t('auth.fullName')}</Text>
      <Input value={form.fullName} onChangeText={set('fullName')} />
      <Text variant="caption" color={colors.muted}>{t('auth.email')}</Text>
      <Input value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
      <Text variant="caption" color={colors.muted}>{t('auth.birthDate')}</Text>
      <Input value={form.birthDate} onChangeText={set('birthDate')} placeholder="DD/MM/YYYY" />
      <Button title={t('common.continue')} onPress={() => router.replace('/auth/rules')} disabled={!form.fullName} />
    </Screen>
  );
}
