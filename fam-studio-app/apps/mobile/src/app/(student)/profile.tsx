import { BackupSignIn } from '@/components/BackupSignIn';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { Button, Card, LanguageSwitch, Loading, Muted, Screen, Subtitle, Title } from '@/components/ui';
import { fmt } from '@/i18n';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

interface SubRow {
  id: string;
  style_name: string;
  hall_name: string;
  lessons: number;
  balance: number;
  status: 'pending_activation' | 'active' | 'expired';
  start_date: string | null;
  last_valid_date: string | null;
  activation_deadline: string;
}

interface JournalRow {
  id: string;
  status: 'booked' | 'cancelled' | 'late_cancelled' | 'studio_cancelled';
  attendance: 'unmarked' | 'attended' | 'absent';
  class_sessions: { starts_at: string; styles: { name: string }; halls: { name: string } };
}

export default function Profile() {
  const { t } = useTranslation();
  const { profile, signOut } = useAuth();
  const [subs, setSubs] = useState<SubRow[] | null>(null);
  const [journal, setJournal] = useState<JournalRow[]>([]);

  const load = useCallback(async () => {
    const [{ data: s }, { data: j }] = await Promise.all([
      supabase.from('subscription_status_v').select('*').eq('student_id', profile!.id).order('purchased_at', { ascending: false }),
      supabase
        .from('bookings')
        .select('id, status, attendance, class_sessions(starts_at, styles(name), halls(name))')
        .eq('student_id', profile!.id)
        .order('booked_at', { ascending: false })
        .limit(50),
    ]);
    setSubs((s ?? []) as SubRow[]);
    const rows = ((j ?? []) as unknown as JournalRow[]).sort(
      (a, b) => new Date(b.class_sessions.starts_at).getTime() - new Date(a.class_sessions.starts_at).getTime(),
    );
    setJournal(rows);
  }, [profile]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const now = Date.now();
  const journalLabel = (r: JournalRow) => {
    if (r.status !== 'booked') return t(`profile.bookingStatus.${r.status}`);
    if (new Date(r.class_sessions.starts_at).getTime() > now) return t('profile.upcoming');
    return t(`profile.${r.attendance}`);
  };

  return (
    <Screen>
      <Title>{[profile?.first_name, profile?.last_name].filter(Boolean).join(' ') || t('profile.title')}</Title>

      <Subtitle>{t('profile.subscriptions')}</Subtitle>
      {!subs ? (
        <Loading />
      ) : subs.length === 0 ? (
        <Muted>{t('profile.noSubs')}</Muted>
      ) : (
        subs.map((s) => (
          <Card key={s.id} testID="subscription-card">
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.primary }}>{s.style_name} · {s.hall_name}</Text>
              <Text style={{ color: s.status === 'expired' ? colors.danger : colors.success }}>{t(`profile.status.${s.status}`)}</Text>
            </View>
            <Text style={{ fontSize: 22, fontWeight: '700', color: colors.text }} testID="lessons-left">
              {t('profile.lessonsLeft', { count: s.balance })}
            </Text>
            {s.status === 'pending_activation' && <Muted>{t('profile.pending', { date: fmt.date(s.activation_deadline) })}</Muted>}
            {s.status === 'active' && (
              <>
                <Text style={{ color: colors.text }} testID="valid-until">{t('profile.validUntil', { date: fmt.date(s.last_valid_date!) })}</Text>
                <Muted>{t('profile.activeFrom', { date: fmt.date(s.start_date!) })}</Muted>
              </>
            )}
            {s.status === 'expired' && <Muted>{t('profile.expired', { date: fmt.date(s.last_valid_date!) })}</Muted>}
          </Card>
        ))
      )}

      <Subtitle>{t('profile.journal')}</Subtitle>
      {journal.length === 0 ? (
        <Muted>{t('common.none')}</Muted>
      ) : (
        <Card>
          {journal.map((r) => (
            <View key={r.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }} testID="journal-row">
              <Text style={{ color: colors.text, flex: 1 }}>
                {fmt.dateTime(r.class_sessions.starts_at)} · {r.class_sessions.styles.name}
              </Text>
              <Text style={{ color: r.attendance === 'attended' ? colors.success : colors.muted }}>{journalLabel(r)}</Text>
            </View>
          ))}
        </Card>
      )}

      <Subtitle>{t('common.language')}</Subtitle>
      <BackupSignIn />
      <LanguageSwitch />
      <Button label={t('common.signOut')} variant="ghost" onPress={signOut} testID="sign-out" />
    </Screen>
  );
}
