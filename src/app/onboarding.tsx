import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Banner, Button, Card, Field, LanguageSwitch, Screen, Title } from '@/features/auth/ui';
import { useAuth } from '@/lib/auth';
import { supabaseRequired as supabase } from '@/lib/supabase';
import { colors, radius, space } from '@/features/auth/theme';
import { errorText, validationText } from '@/features/auth/i18n';
import { localDate, validateRegistration, type RegistrationInput, type ValidationError } from '@/lib/rules';

export default function Onboarding() {
  const { t, i18n } = useTranslation();
  const { session, profile, refreshProfile } = useAuth();
  const [firstName, setFirstName] = useState(profile?.first_name ?? '');
  const [lastName, setLastName] = useState(profile?.last_name ?? '');
  const [email, setEmail] = useState(profile?.email ?? '');
  const [birthDate, setBirthDate] = useState('');
  const [showWaiver, setShowWaiver] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof RegistrationInput, ValidationError>>>({});

  if (!session) return <Redirect href="/login" />;

  // All four fields are required (spec 7.1); the server checks the same rules again.
  const next = () => {
    const found = validateRegistration({ firstName, lastName, email, birthDate }, localDate(new Date()));
    setErrors(found);
    if (Object.keys(found).length) return setError(t('onboarding.required'));
    setError(null);
    setShowWaiver(true);
  };
  const clear = (k: keyof RegistrationInput) => setErrors((e) => ({ ...e, [k]: undefined }));

  const submit = async () => {
    if (!accepted) return setError(t('onboarding.mustAccept'));
    setBusy(true);
    const { error: e } = await supabase.rpc('complete_registration', {
      p_first_name: firstName,
      p_last_name: lastName,
      p_email: email,
      p_birth_date: birthDate.trim(),
      p_language: i18n.language,
      p_accept_waiver: true,
    });
    setBusy(false);
    if (e) {
      setShowWaiver(false);
      return setError(errorText(e.message));
    }
    await refreshProfile();
    router.replace('/');
  };

  return (
    <Screen>
      <Title>{t('onboarding.title')}</Title>
      <LanguageSwitch />
      <Card>
        <Field label={t('onboarding.firstName')} value={firstName} onChangeText={(v) => { setFirstName(v); clear('firstName'); }}
          autoComplete="given-name" maxLength={60} error={validationText(errors.firstName)} testID="first-name" />
        <Field label={t('onboarding.lastName')} value={lastName} onChangeText={(v) => { setLastName(v); clear('lastName'); }}
          autoComplete="family-name" maxLength={60} error={validationText(errors.lastName)} testID="last-name" />
        <Field label={t('onboarding.email')} value={email} onChangeText={(v) => { setEmail(v); clear('email'); }}
          keyboardType="email-address" autoComplete="email" autoCapitalize="none" error={validationText(errors.email)} testID="email" />
        <Field label={t('onboarding.birthDate')} value={birthDate} onChangeText={(v) => { setBirthDate(v); clear('birthDate'); }}
          placeholder="1995-05-20" hint="YYYY-MM-DD" error={validationText(errors.birthDate)} testID="birth-date" />
      </Card>
      <Banner text={error} tone="error" />
      <Button label={t('onboarding.continue')} onPress={next} testID="onboarding-next" />

      <Modal visible={showWaiver} transparent animationType="fade" onRequestClose={() => setShowWaiver(false)}>
        <View style={styles.backdrop}>
          <View style={styles.dialog} accessibilityViewIsModal>
            <Title>{t('onboarding.waiverTitle')}</Title>
            <Text style={styles.waiver}>{t('onboarding.waiverText')}</Text>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: accepted }}
              onPress={() => setAccepted((a) => !a)}
              style={styles.checkRow}
              testID="waiver-checkbox"
            >
              <View style={[styles.box, accepted && styles.boxOn]}>{accepted && <Text style={styles.tick}>✓</Text>}</View>
              <Text style={styles.checkLabel}>{t('onboarding.waiverAccept')}</Text>
            </Pressable>
            <Button label={t('common.confirm')} onPress={submit} disabled={!accepted} busy={busy} testID="waiver-confirm" />
            <Button label={t('common.back')} variant="ghost" onPress={() => setShowWaiver(false)} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(56,18,64,0.55)', justifyContent: 'center', padding: space(4) },
  dialog: { backgroundColor: colors.surface, borderRadius: radius, padding: space(5), gap: space(3), maxWidth: 520, width: '100%', alignSelf: 'center' },
  waiver: { fontSize: 16, lineHeight: 24, color: colors.text },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: space(3), minHeight: 44 },
  box: { width: 26, height: 26, borderRadius: 6, borderWidth: 2, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.primary },
  tick: { color: colors.white, fontWeight: '700' },
  checkLabel: { fontSize: 16, color: colors.text, flex: 1 },
});
