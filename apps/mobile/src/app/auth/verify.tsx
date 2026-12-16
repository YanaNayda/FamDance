import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Input, Screen, Text } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { colors } from '../../theme/tokens';

/** Figma S02 Verify code. */
export default function Verify() {
  const { t } = useTranslation();
  const { phone = '' } = useLocalSearchParams<{ phone: string }>();
  const { verifyCode, profile } = useAuth();
  const [code, setCode] = useState('');

  async function onVerify() {
    try {
      await verifyCode(phone, code);
      // New users have no profile row yet → onboarding.
      router.replace(profile ? '/' : '/auth/create-profile');
    } catch (e) {
      Alert.alert('Error', (e as Error).message);
    }
  }

  return (
    <Screen title={t('auth.verifyTitle')}>
      <Text color={colors.muted}>{t('auth.verifyHint', { phone })}</Text>
      <Input value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={6} placeholder="••••••" />
      <Button title={t('common.continue')} onPress={onVerify} disabled={code.length !== 6} />
    </Screen>
  );
}
