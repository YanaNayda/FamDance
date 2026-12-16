import { normalizeIsraeliPhone, OTP_RESEND_SECONDS, validateEmail, validateOtp, validatePassword, validatePhone } from '@/lib/rules';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Banner, Brand, Button, Chips, Field, LanguageSwitch, Muted, Screen, Subtitle } from '@/features/auth/ui';
import { authErrorText, validationText } from '@/features/auth/i18n';
import { useAuth, type Role } from '@/lib/auth';
import { supabaseRequired as supabase } from '@/lib/supabase';
import { colors, radius, space } from '@/features/auth/theme';

/** The three ways in. The entry only chooses the screen; the role itself always comes from the database. */
export type Entry = 'dancer' | 'teacher' | 'admin';
const ROLE_OF: Record<Entry, Role> = { dancer: 'student', teacher: 'teacher', admin: 'admin' };
const ENTRIES: Entry[] = ['dancer', 'teacher', 'admin'];

type Method = 'phone' | 'email';
type Step = Method | 'forgot' | 'signup';

interface Flow {
  /** Call right before the sign-in request, so the screen waits for the role check. */
  start: () => void;
  /** Call with the result of the sign-in request. */
  done: (userId: string | null) => Promise<void>;
  onError: (e: string | null) => void;
}

/** Main sign-in: SMS code. Backup: email + password, with password reset by email. */
export default function Login() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const [entry, setEntry] = useState<Entry | null>(null);
  const [step, setStep] = useState<Step>('phone');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (session && !checking) return <Redirect href="/" />;

  const go = (s: Step) => {
    setStep(s);
    setError(null);
    setNotice(null);
  };

  const flow: Flow = {
    start: () => setChecking(true),
    onError: setError,
    done: async (userId) => {
      if (!userId || !entry) return setChecking(false);
      const { data } = await supabase.from('profiles').select('role').eq('id', userId).single();
      // После регистрации роль уже решила база (приглашённая преподавательница → teacher), не выкидываем
      if (data?.role !== ROLE_OF[entry] && step !== 'signup') {
        // Signed in through the wrong door: sign out again and say so.
        await supabase.auth.signOut();
        setError(t('auth.wrongEntry', { entry: t(`auth.entries.${entry}`) }));
      }
      setChecking(false);
    },
  };

  if (!entry) {
    return (
      <Screen>
        <Brand />
        <Subtitle>{t('auth.whoAreYou')}</Subtitle>
        {ENTRIES.map((e) => (
          <Pressable
            key={e}
            accessibilityRole="button"
            onPress={() => { setEntry(e); go('phone'); }}
            style={({ pressed }) => [styles.entry, pressed && { opacity: 0.8 }]}
            testID={`entry-${e}`}
          >
            <Text style={styles.entryTitle}>{t(`auth.entries.${e}`)}</Text>
            <Text style={styles.entryText}>{t(`auth.entryHints.${e}`)}</Text>
          </Pressable>
        ))}
        <Button
          label={t('auth.registerNew')}
          onPress={() => { setEntry('dancer'); go('signup'); }}
          testID="register-new"
        />
        <Muted>{t('auth.registerHint')}</Muted>
        <LanguageSwitch />
      </Screen>
    );
  }

  return (
    <Screen>
      <Brand />
      <View style={styles.header}>
        <Subtitle>{t('auth.signInAs', { entry: t(`auth.entries.${entry}`) })}</Subtitle>
        <Button label={t('auth.changeEntry')} variant="ghost" onPress={() => { setEntry(null); setError(null); setNotice(null); }} testID="change-entry" />
      </View>
      {(step === 'phone' || step === 'email') && (
        <Chips<Method>
          options={[{ value: 'phone', label: t('auth.byPhone') }, { value: 'email', label: t('auth.byEmail') }]}
          value={step}
          onChange={go}
          testIDPrefix="method"
        />
      )}
      {step === 'phone' && <PhoneSignIn flow={flow} entry={entry} />}
      {step === 'email' && <EmailSignIn flow={flow} entry={entry} onForgot={() => go('forgot')} />}
      {(step === 'email' || step === 'phone') && entry !== 'admin' && (
        <Button label={t('auth.signUpLink')} variant="ghost" onPress={() => go('signup')} testID="signup-link" />
      )}
      {step === 'signup' && <SignUp flow={flow} onSent={setNotice} onBack={() => go('email')} />}
      {step === 'forgot' && <ForgotPassword onError={setError} onSent={setNotice} onBack={() => go('email')} />}
      <Banner text={error} tone="error" />
      <Banner text={notice} tone="success" />
      <LanguageSwitch />
    </Screen>
  );
}

function PhoneSignIn({ flow, entry }: { flow: Flow; entry: Entry }) {
  const { t } = useTranslation();
  const [phoneInput, setPhoneInput] = useState('');
  const [phone, setPhone] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const send = async (target: string) => {
    setBusy(true);
    flow.onError(null);
    const { error } = await supabase.auth.signInWithOtp({ phone: target });
    setBusy(false);
    if (error) return flow.onError(authErrorText(error));
    setPhone(target);
    setWait(OTP_RESEND_SECONDS);
  };

  const submitPhone = () => {
    const e = validatePhone(phoneInput);
    setFieldError(validationText(e));
    if (!e) send(normalizeIsraeliPhone(phoneInput)!);
  };

  const verify = async () => {
    const e = validateOtp(code);
    setFieldError(validationText(e));
    if (e || !phone) return;
    setBusy(true);
    flow.onError(null);
    flow.start();
    const { data, error } = await supabase.auth.verifyOtp({ phone, token: code.trim(), type: 'sms' });
    setBusy(false);
    if (error) flow.onError(authErrorText({ ...error, code: error.code ?? 'otp_expired' }));
    await flow.done(error ? null : data.user?.id ?? null);
  };

  if (!phone) {
    return (
      <>
        <Muted>{t(entry === 'dancer' ? 'login.subtitle' : 'auth.staffSubtitle')}</Muted>
        <Field
          label={t('login.phone')}
          placeholder={t('login.phonePlaceholder')}
          keyboardType="phone-pad"
          autoComplete="tel"
          value={phoneInput}
          onChangeText={(v) => { setPhoneInput(v); setFieldError(null); }}
          onSubmitEditing={submitPhone}
          error={fieldError}
          testID="phone-input"
        />
        <Button label={t('login.sendCode')} onPress={submitPhone} busy={busy} testID="send-code" />
      </>
    );
  }

  return (
    <>
      <Muted>{t('auth.codeSentTo', { phone: phone.replace('+972', '0') })}</Muted>
      <Field
        label={t('login.code')}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        maxLength={6}
        value={code}
        onChangeText={(v) => { setCode(v.replace(/\D/g, '')); setFieldError(null); }}
        onSubmitEditing={verify}
        error={fieldError}
        testID="code-input"
      />
      <Button label={t('login.verify')} onPress={verify} busy={busy} testID="verify-code" />
      <Button
        label={wait > 0 ? t('auth.resendIn', { seconds: wait }) : t('auth.resend')}
        variant="ghost"
        disabled={wait > 0 || busy}
        onPress={() => send(phone)}
        testID="resend-code"
      />
      <Button label={t('login.changePhone')} variant="ghost" onPress={() => { setPhone(null); setCode(''); flow.onError(null); }} />
    </>
  );
}

function EmailSignIn({ flow, entry, onForgot }: { flow: Flow; entry: Entry; onForgot: () => void }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null }>({});
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const e = { email: validationText(validateEmail(email)), password: password ? null : validationText('password_too_short') };
    setErrors(e);
    if (e.email || e.password) return;
    setBusy(true);
    flow.onError(null);
    flow.start();
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    setBusy(false);
    if (error) flow.onError(authErrorText(error));
    await flow.done(error ? null : data.user?.id ?? null);
  };

  return (
    <>
      <Field
        label={t('auth.email')}
        keyboardType="email-address"
        autoComplete="email"
        autoCapitalize="none"
        value={email}
        onChangeText={(v) => { setEmail(v); setErrors((x) => ({ ...x, email: null })); }}
        error={errors.email}
        testID="email-input"
      />
      <Field
        label={t('auth.password')}
        secureTextEntry
        autoComplete="current-password"
        value={password}
        onChangeText={(v) => { setPassword(v); setErrors((x) => ({ ...x, password: null })); }}
        onSubmitEditing={submit}
        error={errors.password}
        testID="password-input"
      />
      <Button label={t('auth.signIn')} onPress={submit} busy={busy} testID="sign-in-email" />
      <Button label={t('auth.forgot')} variant="ghost" onPress={onForgot} testID="forgot-link" />
      <Muted>{t(entry === 'dancer' ? 'auth.noPasswordYet' : 'auth.noPasswordYetStaff')}</Muted>
    </>
  );
}

/**
 * Регистрация ученицы по email + пароль (добавлено к входу по SMS: на хакатоне SMS-провайдера нет).
 * Профиль создаёт триггер в базе (роль student), дальше /onboarding — анкета и заявление.
 */
function SignUp({ flow, onSent, onBack }: { flow: Flow; onSent: (m: string) => void; onBack: () => void }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null }>({});
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const e = { email: validationText(validateEmail(email)), password: validationText(validatePassword(password, confirm)) };
    setErrors(e);
    if (e.email || e.password) return;
    const address = email.trim().toLowerCase();
    setBusy(true);
    flow.onError(null);
    flow.start();
    const { data, error } = await supabase.auth.signUp({ email: address, password });
    setBusy(false);
    if (error) flow.onError(authErrorText(error));
    // Если в Supabase включено подтверждение email, сессии ещё нет — просим открыть письмо
    if (!error && !data.session) onSent(t('auth.checkEmail', { email: address }));
    await flow.done(error ? null : data.session?.user.id ?? null);
  };

  return (
    <>
      <Subtitle>{t('auth.signUp')}</Subtitle>
      <Field label={t('auth.email')} keyboardType="email-address" autoComplete="email" autoCapitalize="none" value={email}
        onChangeText={(v) => { setEmail(v); setErrors((x) => ({ ...x, email: null })); }} error={errors.email} testID="signup-email" />
      <Field label={t('auth.newPassword')} secureTextEntry autoComplete="new-password" value={password} hint={t('auth.passwordHint')}
        onChangeText={(v) => { setPassword(v); setErrors((x) => ({ ...x, password: null })); }} testID="signup-password" />
      <Field label={t('auth.confirmPassword')} secureTextEntry autoComplete="new-password" value={confirm} onSubmitEditing={submit}
        onChangeText={(v) => { setConfirm(v); setErrors((x) => ({ ...x, password: null })); }} error={errors.password} testID="signup-confirm" />
      <Button label={t('auth.signUp')} onPress={submit} busy={busy} testID="signup-submit" />
      <Button label={t('auth.haveAccount')} variant="ghost" onPress={onBack} />
    </>
  );
}

function ForgotPassword({ onError, onSent, onBack }: { onError: (e: string | null) => void; onSent: (m: string) => void; onBack: () => void }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const e = validateEmail(email);
    setFieldError(validationText(e));
    if (e) return;
    setBusy(true);
    onError(null);
    // The email template builds its own link (/reset-password?token_hash=...), so no redirect URL is needed.
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
    setBusy(false);
    // Same message whether or not the address exists, so the form can't be used to find accounts.
    if (error && error.code !== 'user_not_found') return onError(authErrorText(error));
    onSent(t('auth.linkSent'));
  };

  return (
    <>
      <Subtitle>{t('auth.forgotTitle')}</Subtitle>
      <Muted>{t('auth.forgotText')}</Muted>
      <Field
        label={t('auth.email')}
        keyboardType="email-address"
        autoComplete="email"
        autoCapitalize="none"
        value={email}
        onChangeText={(v) => { setEmail(v); setFieldError(null); }}
        onSubmitEditing={submit}
        error={fieldError}
        testID="forgot-email"
      />
      <Button label={t('auth.sendLink')} onPress={submit} busy={busy} testID="send-reset-link" />
      <Button label={t('auth.backToSignIn')} variant="ghost" onPress={onBack} testID="back-to-signin" />
    </>
  );
}

const styles = StyleSheet.create({
  entry: {
    backgroundColor: colors.surface, borderRadius: radius, padding: space(4), gap: space(1),
    borderWidth: 1, borderColor: colors.accent, minHeight: 64,
  },
  entryTitle: { fontSize: 20, fontWeight: '600', color: colors.primary },
  entryText: { fontSize: 14, color: colors.muted },
  header: { gap: space(2) },
});
