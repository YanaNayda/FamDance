import { localDate } from '@fam/rules';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { Banner, Button, Card, Loading, Muted, Screen, Title } from '@/components/ui';
import { errorText, fmt } from '@/i18n';
import { useAuth } from '@/lib/auth';
import type { ScheduleItem } from '@/lib/schedule';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

interface RosterRow {
  booking_id: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  status: 'booked' | 'cancelled' | 'late_cancelled' | 'studio_cancelled';
  attendance: 'unmarked' | 'attended' | 'absent';
  balance: number;
  last_valid_date: string | null;
}

/** Roster for teachers (their own classes) and managers: who is booked, mark attendance. */
export default function SessionRoster() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, profile } = useAuth();
  const [info, setInfo] = useState<ScheduleItem | null>(null);
  const [rows, setRows] = useState<RosterRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [{ data: s }, { data: r, error: e }] = await Promise.all([
      supabase.from('schedule_v').select('*').eq('id', id).single(),
      supabase.rpc('session_roster', { p_session_id: id }),
    ]);
    setInfo(s as ScheduleItem);
    if (e) setError(errorText(e.message));
    setRows((r ?? []) as RosterRow[]);
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!session) return <Redirect href="/login" />;
  if (profile && profile.role === 'student') return <Redirect href="/" />;

  const mark = async (row: RosterRow, value: 'attended' | 'absent') => {
    setBusy(row.booking_id);
    const { error: e } = await supabase.rpc('mark_attendance', { p_booking_id: row.booking_id, p_mark: value });
    setBusy(null);
    setError(e ? errorText(e.message) : null);
    await load();
  };

  const canMark = info ? info.session_date <= localDate(new Date()) : false;
  const active = (rows ?? []).filter((r) => r.status === 'booked');
  const others = (rows ?? []).filter((r) => r.status !== 'booked');

  return (
    <Screen>
      <Button label={`← ${t('common.back')}`} variant="ghost" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      {info && (
        <>
          <Title>{info.style_name} · {fmt.time(info.starts_at)}</Title>
          <Muted>{fmt.dayHeader(info.starts_at)} · {info.hall_name}</Muted>
        </>
      )}
      {!canMark && <Muted>{t('teacher.notYet')}</Muted>}
      <Banner text={error} tone="error" />
      {!rows ? (
        <Loading />
      ) : active.length === 0 ? (
        <Muted>{t('teacher.noStudents')}</Muted>
      ) : (
        active.map((r) => {
          const name = [r.first_name, r.last_name].filter(Boolean).join(' ') || r.phone || '';
          return (
            <Card key={r.booking_id} testID={`roster-${name}`}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <Text style={{ fontSize: 17, fontWeight: '700', color: colors.text }}>{name}</Text>
                <Text style={{ color: colors.muted }}>
                  {t('teacher.balance', { count: r.balance })}
                  {r.last_valid_date ? ` · ${t('teacher.validUntil', { date: fmt.date(r.last_valid_date) })}` : ''}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Button
                    label={`${r.attendance === 'attended' ? '✓ ' : ''}${t('teacher.attended')}`}
                    variant={r.attendance === 'attended' ? 'primary' : 'ghost'}
                    onPress={() => mark(r, 'attended')}
                    disabled={!canMark}
                    busy={busy === r.booking_id}
                    testID="mark-attended"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Button
                    label={`${r.attendance === 'absent' ? '✓ ' : ''}${t('teacher.absent')}`}
                    variant={r.attendance === 'absent' ? 'danger' : 'ghost'}
                    onPress={() => mark(r, 'absent')}
                    disabled={!canMark}
                    testID="mark-absent"
                  />
                </View>
              </View>
            </Card>
          );
        })
      )}
      {others.length > 0 && (
        <Card>
          {others.map((r) => (
            <Muted key={r.booking_id}>
              {[r.first_name, r.last_name].filter(Boolean).join(' ')} · {t(`profile.bookingStatus.${r.status}`)}
            </Muted>
          ))}
        </Card>
      )}
    </Screen>
  );
}
