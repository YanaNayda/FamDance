import { validateEmail, validatePassword } from '@/lib/rules';
import type { User } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Banner, Button, Card, Field, Muted, Subtitle } from '@/features/auth/ui';
import { authErrorText, validationText } from '@/features/auth/i18n';
import { useAuth } from '@/lib/auth';
import { supabaseRequired as supabase } from '@/lib/supabase';

type Status = 'none' | 'pending' | 'active';

function statusOf(user: User | null): Status {
  if (!user) return 'none';
  if (user.new_email) return 'pending';
  return user.email ? 'active' : 'none';
}

/**
 * Backup sign-in (decision on top of spec 1.6): besides the SMS code, a person can add
 * email + password. The email is confirmed by a link; a forgotten password is reset by email.
 */
export function BackupSignIn() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const [user, setUser] = useState<User | null>(null);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null }>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    setUser(data.user);
    setEmail((e) => e || data.user?.new_email || data.user?.email || profile?.email || '');
  }, [profile?.email]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- загрузка данных пользователя при открытии
  useEffect(() => { load(); }, [load]);

  const status = statusOf(user);

  const save = async () => {
    const changingEmail = status === 'none';
    const e = {
      email: changingEmail ? validationText(validateEmail(email)) : null,
      password: validationText(validatePassword(password, confirm)),
    };
    setErrors(e);
    if (e.email || e.password) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const { error: err } = await supabase.auth.updateUser(
      changingEmail ? { email: email.trim().toLowerCase(), password } : { password },
    );
    setBusy(false);
    if (err) return setError(authErrorText(err));
    setPassword('');
    setConfirm('');
    setOpen(false);
    setNotice(changingEmail ? t('auth.backupPending', { email: email.trim().toLowerCase() }) : t('auth.backupSaved'));
    await load();
  };

  return (
    <Card testID="backup-signin">
      <Subtitle>{t('auth.backupTitle')}</Subtitle>
      {status === 'none' && <Muted>{t('auth.backupExplain')}</Muted>}
      {status === 'pending' && <Muted>{t('auth.backupPending', { email: user?.new_email })}</Muted>}
      {status === 'active' && <Muted>{t('auth.backupActive', { email: user?.email })}</Muted>}
      {open ? (
        <>
          {status === 'none' && (
            <Field
              label={t('auth.email')}
              keyboardType="email-address"
              autoComplete="email"
              autoCapitalize="none"
              value={email}
              onChangeText={(v) => { setEmail(v); setErrors((x) => ({ ...x, email: null })); }}
              error={errors.email}
              testID="backup-email"
            />
          )}
          <Field
            label={t('auth.newPassword')}
            secureTextEntry
            autoComplete="new-password"
            value={password}
            onChangeText={(v) => { setPassword(v); setErrors((x) => ({ ...x, password: null })); }}
            hint={t('auth.passwordHint')}
            testID="backup-password"
          />
          <Field
            label={t('auth.confirmPassword')}
            secureTextEntry
            autoComplete="new-password"
            value={confirm}
            onChangeText={(v) => { setConfirm(v); setErrors((x) => ({ ...x, password: null })); }}
            onSubmitEditing={save}
            error={errors.password}
            testID="backup-confirm"
          />
          <Button label={t('auth.savePassword')} onPress={save} busy={busy} testID="backup-save" />
          <Button label={t('common.back')} variant="ghost" onPress={() => setOpen(false)} />
        </>
      ) : (
        <Button
          label={status === 'none' ? t('auth.backupTitle') : t('auth.changePassword')}
          variant="secondary"
          onPress={() => { setOpen(true); setNotice(null); }}
          testID="backup-open"
        />
      )}
      <Banner text={error} tone="error" />
      <Banner text={notice} tone="success" />
    </Card>
  );
}
