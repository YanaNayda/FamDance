import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { LanguagePicker } from '../../components/LanguagePicker';
import { Button, Input, Screen, Text } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { hasBackend } from '../../lib/supabase';
import { colors, space } from '../../theme/tokens';

/** Figma S01 Login. SMS one-time code (spec §2). */
export default function Login() {
  const { t } = useTranslation();
  const { sendCode, devLogin } = useAuth();
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSend() {
    setBusy(true);
    try {
      await sendCode(phone);
      router.push({ pathname: '/auth/verify', params: { phone } });
    } catch (e) {
      Alert.alert('Error', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Text variant="display" color={colors.primary} style={{ marginTop: 48 }}>FAM</Text>
      <Text variant="title" style={{ marginBottom: space.xl }}>{t('auth.welcome')}</Text>
      <LanguagePicker />
      <Text variant="caption" color={colors.muted} style={{ marginTop: space.xl }}>{t('auth.phone')}</Text>
      <Input value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+972 5X XXX XXXX" />
      <Button title={t('auth.sendCode')} onPress={onSend} disabled={busy || (hasBackend && phone.length < 9)} />

      {!hasBackend && (
        <View style={{ marginTop: space.xxl }}>
          <Text variant="overline" color={colors.muted}>{t('auth.devLogin')}</Text>
          <Button kind="ghost" title="Student · Maya" onPress={() => { devLogin('student'); router.replace('/'); }} />
          <Button kind="ghost" title="Teacher · Natali" onPress={() => { devLogin('teacher'); router.replace('/'); }} />
          <Button kind="ghost" title="Admin · Valeria" onPress={() => { devLogin('admin'); router.replace('/'); }} />
        </View>
      )}
    </Screen>
  );
}
