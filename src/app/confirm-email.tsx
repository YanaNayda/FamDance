import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Banner, Brand, Button, Loading, Muted, Screen, Title } from '@/features/auth/ui';
import { useAuth } from '@/lib/auth';
import { supabaseRequired as supabase } from '@/lib/supabase';

/** Opened from the confirmation email sent when someone adds email + password sign-in. */
export default function ConfirmEmail() {
  const { t } = useTranslation();
  const { refreshProfile } = useAuth();
  const { token_hash, type } = useLocalSearchParams<{ token_hash?: string; type?: string }>();
  const linkOk = !!token_hash && type === 'email_change';
  const [state, setState] = useState<'checking' | 'ok' | 'invalid'>(linkOk ? 'checking' : 'invalid');
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    if (!token_hash || type !== 'email_change') return;
    supabase.auth.verifyOtp({ token_hash, type: 'email_change' }).then(async ({ error }) => {
      setState(error ? 'invalid' : 'ok');
      if (!error) await refreshProfile();
    });
  }, [token_hash, type, refreshProfile]);

  return (
    <Screen>
      <Brand />
      <Title>{t('auth.confirmTitle')}</Title>
      {state === 'checking' && <><Muted>{t('auth.checkingLink')}</Muted><Loading /></>}
      {state === 'ok' && <Banner text={t('auth.emailConfirmed')} tone="success" />}
      {state === 'invalid' && <Banner text={t('auth.linkInvalid')} tone="error" />}
      {state !== 'checking' && <Button label={t('auth.continue')} onPress={() => router.replace('/')} testID="confirm-continue" />}
    </Screen>
  );
}
