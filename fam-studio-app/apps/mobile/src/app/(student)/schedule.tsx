import { decideCancel, freeCancelUntil, REGISTRATION_CLOSES_HOURS } from '@fam/rules';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { Banner, Button, Card, Chips, Loading, Muted, Screen, Subtitle, Title } from '@/components/ui';
import { errorText, fmt } from '@/i18n';
import { useAuth } from '@/lib/auth';
import { groupByDate, loadSchedule, type ScheduleItem } from '@/lib/schedule';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

interface MyBooking {
  id: string;
  session_id: string;
  status: 'booked' | 'late_cancelled';
}

type Msg = { text: string; tone: 'success' | 'error' | 'info' };

export default function StudentSchedule() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const [items, setItems] = useState<ScheduleItem[] | null>(null);
  const [mine, setMine] = useState<Record<string, MyBooking>>({});
  const [hall, setHall] = useState<string>('all');
  const [style, setStyle] = useState<string>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Record<string, Msg>>({});
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const sessions = await loadSchedule(0, 31);
      const { data: bookings } = await supabase
        .from('bookings')
        .select('id, session_id, status')
        .eq('student_id', profile!.id)
        .in('status', ['booked', 'late_cancelled'])
        .in('session_id', sessions.map((s) => s.id));
      setItems(sessions);
      setMine(Object.fromEntries((bookings ?? []).map((b) => [b.session_id, b as MyBooking])));
      setLoadError(null);
    } catch {
      setLoadError(t('errors.generic'));
    }
  }, [profile, t]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const halls = useMemo(() => uniq(items ?? [], 'hall_id', 'hall_name'), [items]);
  const styles = useMemo(() => uniq(items ?? [], 'style_id', 'style_name'), [items]);
  const visible = (items ?? []).filter((i) => (hall === 'all' || i.hall_id === hall) && (style === 'all' || i.style_id === style));

  const say = (sessionId: string, msg: Msg) => setMsgs((m) => ({ ...m, [sessionId]: msg }));

  const book = async (s: ScheduleItem) => {
    setBusyId(s.id);
    const { error } = await supabase.rpc('book_session', { p_session_id: s.id });
    setBusyId(null);
    say(s.id, error ? { text: errorText(error.message), tone: 'error' } : { text: t('schedule.bookedOk'), tone: 'success' });
    await load();
  };

  const cancel = async (s: ScheduleItem, booking: MyBooking) => {
    setBusyId(s.id);
    setConfirmId(null);
    const { data, error } = await supabase.rpc('cancel_booking', { p_booking_id: booking.id });
    setBusyId(null);
    if (error) say(s.id, { text: errorText(error.message), tone: 'error' });
    else say(s.id, { text: data === 'refund' ? t('schedule.cancelRefund') : t('schedule.cancelLate'), tone: data === 'refund' ? 'success' : 'info' });
    await load();
  };

  return (
    <Screen>
      <Title>{t('schedule.title')}</Title>
      <Chips options={[{ value: 'all', label: t('schedule.allHalls') }, ...halls]} value={hall} onChange={setHall} />
      <Chips options={[{ value: 'all', label: t('schedule.allStyles') }, ...styles]} value={style} onChange={setStyle} />
      <Banner text={loadError} tone="error" />
      {!items ? (
        <Loading />
      ) : visible.length === 0 ? (
        <Muted>{t('common.none')}</Muted>
      ) : (
        groupByDate(visible).map(([date, sessions]) => (
          <View key={date} style={{ gap: 8 }}>
            <Subtitle>{fmt.dayHeader(sessions[0].starts_at)}</Subtitle>
            {sessions.map((s) => {
              const booking = mine[s.id];
              const now = new Date();
              const starts = new Date(s.starts_at);
              const closed = starts.getTime() - now.getTime() < REGISTRATION_CLOSES_HOURS * 3_600_000;
              const left = Math.max(0, s.capacity - s.booked_count);
              const cancelOutcome = decideCancel(now, starts);
              return (
                <Card key={s.id} testID={`session-${s.style_name}-${s.session_date}`}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                    <Text style={{ fontSize: 18, fontWeight: '700', color: colors.primary }}>
                      {fmt.time(s.starts_at)} · {s.style_name}
                    </Text>
                    <Text style={{ color: colors.muted }}>{s.hall_name}</Text>
                  </View>
                  <Muted>
                    {s.substitute_teacher_id ? t('schedule.substitute', { name: s.substitute_name }) : t('schedule.with', { name: s.teacher_name })}
                  </Muted>

                  {s.status === 'cancelled' ? (
                    <Text style={{ color: colors.danger }}>{t('schedule.cancelled')}</Text>
                  ) : booking?.status === 'late_cancelled' ? (
                    <Muted>{t('schedule.lateCancelled')}</Muted>
                  ) : booking ? (
                    <>
                      <Text style={{ color: colors.success, fontWeight: '600' }}>✓ {t('schedule.booked')}</Text>
                      {cancelOutcome === 'refund' && <Muted>{t('schedule.freeUntil', { time: fmt.dateTime(freeCancelUntil(starts)) })}</Muted>}
                      {cancelOutcome !== 'not_allowed' &&
                        (confirmId === s.id ? (
                          <>
                            <Text style={{ color: cancelOutcome === 'late' ? colors.warning : colors.text }}>
                              {cancelOutcome === 'late' ? t('schedule.lateWarning') : t('schedule.confirmCancel')}
                            </Text>
                            <Button label={t('common.confirm')} variant="danger" onPress={() => cancel(s, booking)} busy={busyId === s.id} testID="confirm-cancel" />
                            <Button label={t('common.back')} variant="ghost" onPress={() => setConfirmId(null)} />
                          </>
                        ) : (
                          <Button label={t('schedule.cancelBooking')} variant="ghost" onPress={() => setConfirmId(s.id)} testID="cancel-booking" />
                        ))}
                    </>
                  ) : closed ? (
                    <Muted>{t('schedule.closed')}</Muted>
                  ) : (
                    <>
                      <Muted>{left > 0 ? t('schedule.spots', { left, total: s.capacity }) : t('schedule.full')}</Muted>
                      <Button label={t('schedule.book')} onPress={() => book(s)} busy={busyId === s.id} disabled={left === 0} testID="book" />
                    </>
                  )}
                  {msgs[s.id] && <Banner text={msgs[s.id].text} tone={msgs[s.id].tone} />}
                </Card>
              );
            })}
          </View>
        ))
      )}
    </Screen>
  );
}

function uniq(items: ScheduleItem[], idKey: 'hall_id' | 'style_id', nameKey: 'hall_name' | 'style_name') {
  const m = new Map<string, string>();
  for (const i of items) m.set(i[idKey], i[nameKey]);
  return [...m.entries()].map(([value, label]) => ({ value, label }));
}
