// Пускает в админку только после входа (когда подключён Supabase).
// Это удобство для экрана; настоящая защита — RLS в базе: не-админ всё равно не получит данные.
// Временный вход по email + пароль. Коллега делает общий вход по SMS-коду — тогда этот экран заменим.
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Text, TextInput, View } from 'react-native';

import { FAM } from '@/constants/fam';
import { useI18n } from '@/i18n';

import { useAdmin } from './store';
import { Button, Card, s } from './ui';

export function AdminGate({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const { mode, error, signIn, signOut, reload } = useAdmin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  if (mode === 'demo' || mode === 'live') return <>{children}</>;

  const wrap = { flex: 1, backgroundColor: FAM.bg, justifyContent: 'center' as const, padding: 24, gap: 14 };

  if (mode === 'loading') {
    return <View style={wrap}><ActivityIndicator color={FAM.primary} size="large" /></View>;
  }

  if (mode === 'error') {
    return (
      <View style={wrap}>
        <Card>
          <Text style={{ fontSize: 17, fontWeight: '700', color: FAM.text }}>{t('auth.error')}</Text>
          <Text style={{ color: FAM.danger }}>{error}</Text>
        </Card>
        <Button label={t('auth.retry')} onPress={reload} />
        <Button label={t('auth.signOut')} kind="secondary" onPress={signOut} />
      </View>
    );
  }

  return (
    <View style={wrap}>
      <Text style={{ fontSize: 28, fontWeight: '700', color: FAM.primary, textAlign: 'center' }}>FAM</Text>
      <Text style={[s.sub, { textAlign: 'center' }]}>{t('auth.title')}</Text>
      <Card>
        <TextInput value={email} onChangeText={setEmail} placeholder="Email" autoCapitalize="none" keyboardType="email-address"
          placeholderTextColor={FAM.lilac} style={s.input} />
        <TextInput value={password} onChangeText={setPassword} placeholder={t('auth.password')} secureTextEntry
          placeholderTextColor={FAM.lilac} style={s.input} />
        {error ? <Text style={{ color: FAM.danger, fontSize: 13 }}>{error}</Text> : null}
        <Button label={t('auth.signIn')} disabled={busy || !email || !password}
          onPress={async () => { setBusy(true); await signIn(email, password); setBusy(false); }} />
      </Card>
    </View>
  );
}
