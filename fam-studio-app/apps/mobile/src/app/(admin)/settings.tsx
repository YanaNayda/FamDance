import { BackupSignIn } from '@/components/BackupSignIn';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';
import { Banner, Button, Card, Chips, Field, LanguageSwitch, Muted, Screen, Subtitle, Title } from '@/components/ui';
import { errorText } from '@/i18n';
import { useAuth } from '@/lib/auth';
import { personName, useReference } from '@/lib/reference';
import { normalizeIsraeliPhone, supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

interface Invite { phone: string; role: 'teacher' | 'admin'; first_name: string | null; last_name: string | null }

export default function AdminSettings() {
  const { t } = useTranslation();
  const { signOut } = useAuth();
  const ref = useReference();
  const [invites, setInvites] = useState<Invite[]>([]);
  const [hall, setHall] = useState({ name: '', address: '' });
  const [style, setStyle] = useState('');
  const [staff, setStaff] = useState({ phone: '', first: '', last: '', role: 'teacher' as 'teacher' | 'admin' });
  const [msg, setMsg] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);

  const loadInvites = useCallback(async () => {
    const { data } = await supabase.from('staff_invites').select('*').order('created_at');
    setInvites(data ?? []);
  }, []);
  useFocusEffect(useCallback(() => { loadInvites(); }, [loadInvites]));

  const done = async (error: { message: string } | null) => {
    setMsg(error ? { text: errorText(error.message), tone: 'error' } : { text: t('admin.saved'), tone: 'success' });
    if (!error) {
      await ref.reload();
      await loadInvites();
    }
  };

  const addHall = async () => {
    if (!hall.name.trim()) return setMsg({ text: t('admin.fillAll'), tone: 'error' });
    const { error } = await supabase.from('halls').insert({ name: hall.name.trim(), address: hall.address.trim() });
    if (!error) setHall({ name: '', address: '' });
    await done(error);
  };

  const addStyle = async () => {
    if (!style.trim()) return setMsg({ text: t('admin.fillAll'), tone: 'error' });
    const { error } = await supabase.from('styles').insert({ name: style.trim() });
    if (!error) setStyle('');
    await done(error);
  };

  const addStaff = async () => {
    const phone = normalizeIsraeliPhone(staff.phone);
    if (!phone || !staff.first.trim()) return setMsg({ text: t('admin.fillAll'), tone: 'error' });
    const { error } = await supabase.from('staff_invites').insert({
      phone: phone.slice(1), role: staff.role, first_name: staff.first.trim(), last_name: staff.last.trim() || null,
    });
    if (!error) setStaff({ phone: '', first: '', last: '', role: 'teacher' });
    await done(error);
  };

  const joined = new Set(ref.teachers.map((p) => personName(p)));

  return (
    <Screen>
      <Title>{t('tabs.settings')}</Title>
      <Banner text={msg?.text ?? null} tone={msg?.tone} />

      <Subtitle>{t('admin.halls')}</Subtitle>
      <Card>
        {ref.halls.map((h) => <Text key={h.id} style={{ color: colors.text }}>{h.name}</Text>)}
        <Field label={t('admin.name')} value={hall.name} onChangeText={(v) => setHall({ ...hall, name: v })} />
        <Field label={t('admin.address')} value={hall.address} onChangeText={(v) => setHall({ ...hall, address: v })} />
        <Button label={t('common.add')} onPress={addHall} variant="secondary" />
      </Card>

      <Subtitle>{t('admin.styles')}</Subtitle>
      <Card>
        <Text style={{ color: colors.text }}>{ref.styles.map((s) => s.name).join(' · ')}</Text>
        <Field label={t('admin.name')} value={style} onChangeText={setStyle} />
        <Button label={t('common.add')} onPress={addStyle} variant="secondary" />
      </Card>

      <Subtitle>{t('admin.staff')}</Subtitle>
      <Card>
        {invites.map((i) => {
          const name = personName(i);
          return (
            <Text key={i.phone} style={{ color: colors.text }}>
              {name} · +{i.phone} · {t(`admin.roles.${i.role}`)}
              {joined.has(name) ? '' : ` · ${t('admin.invited')}`}
            </Text>
          );
        })}
        <Field label={t('admin.phone')} value={staff.phone} onChangeText={(v) => setStaff({ ...staff, phone: v })} keyboardType="phone-pad" />
        <Field label={t('admin.firstName')} value={staff.first} onChangeText={(v) => setStaff({ ...staff, first: v })} />
        <Field label={t('admin.lastName')} value={staff.last} onChangeText={(v) => setStaff({ ...staff, last: v })} />
        <Muted>{t('admin.role')}</Muted>
        <Chips
          options={[{ value: 'teacher', label: t('admin.roles.teacher') }, { value: 'admin', label: t('admin.roles.admin') }]}
          value={staff.role}
          onChange={(v) => setStaff({ ...staff, role: v })}
        />
        <Button label={t('common.add')} onPress={addStaff} variant="secondary" />
      </Card>

      <Subtitle>{t('common.language')}</Subtitle>
      <BackupSignIn />
      <LanguageSwitch />
      <Button label={t('common.signOut')} variant="ghost" onPress={signOut} testID="sign-out" />
    </Screen>
  );
}
