import { validatePassword } from '@/lib/rules';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Banner, Brand, Button, Field, Loading, Muted, Screen, Title } from '@/features/auth/ui';
import { authErrorText, validationText } from '@/features/auth/i18n';
import { supabaseRequired as supabase } from '@/lib/supabase';

type State = 'checking' | 'ready' | 'invalid' | 'done';

/** Opened from the reset email: verifies the one-time link, then lets the person choose a new password. */
export default function ResetPassword() {
  const { t } = useTranslation();
  const { token_hash, type } = useLocalSearchParams<{ token_hash?: string; type?: string }>();
  const [state, setState] = useState<State>(token_hash && type === 'recovery' ? 'checking' : 'invalid');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const verified = useRef(false);

  useEffect(() => {
    if (verified.current) return;
    verified.current = true;
    if (!token_hash || type !== 'recovery') return;
    supabase.auth.verifyOtp({ token_hash, type: 'recovery' }).then(({ error: e }) => setState(e ? 'invalid' : 'ready'));
  }, [token_hash, type]);

  const save = async () => {
    const e = validatePassword(password, confirm);
    setFieldError(validationText(e));
    if (e) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) return setError(authErrorText(err));
    setState('done');
  };

  return (
    <Screen>
      <Brand />
      <Title>{t('auth.resetTitle')}</Title>
      {state === 'checking' && <><Muted>{t('auth.checkingLink')}</Muted><Loading /></>}
      {state === 'invalid' && (
        <>
          <Banner text={t('auth.linkInvalid')} tone="error" />
          <Button label={t('auth.backToSignIn')} onPress={() => router.replace('/login')} />
        </>
      )}
      {state === 'ready' && (
        <>
          <Field
            label={t('auth.newPassword')}
            secureTextEntry
            autoComplete="new-password"
            value={password}
            onChangeText={(v) => { setPassword(v); setFieldError(null); }}
            hint={t('auth.passwordHint')}
            testID="new-password"
          />
          <Field
            label={t('auth.confirmPassword')}
            secureTextEntry
            autoComplete="new-password"
            value={confirm}
            onChangeText={(v) => { setConfirm(v); setFieldError(null); }}
            onSubmitEditing={save}
            error={fieldError}
            testID="confirm-password"
          />
          <Button label={t('auth.savePassword')} onPress={save} busy={busy} testID="save-password" />
          <Banner text={error} tone="error" />
        </>
      )}
      {state === 'done' && (
        <>
          <Banner text={t('auth.resetDone')} tone="success" />
          <Button label={t('auth.continue')} onPress={() => router.replace('/')} testID="reset-continue" />
        </>
      )}
    </Screen>
  );
}
