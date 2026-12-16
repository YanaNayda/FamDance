import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';
import { SessionList } from '@/components/SessionList';
import { Banner, Button, Card, Chips, Field, Loading, Muted, Screen, Subtitle, Title } from '@/components/ui';
import { errorText } from '@/i18n';
import { personName, useReference } from '@/lib/reference';
import { loadSchedule, type ScheduleItem } from '@/lib/schedule';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

interface TemplateRow {
  id: string; weekday: number; start_time: string; capacity: number;
  styles: { name: string }; halls: { name: string }; profiles: { first_name: string | null; last_name: string | null } | null;
}

export default function AdminSchedule() {
  const { t } = useTranslation();
  const ref = useReference();
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [sessions, setSessions] = useState<ScheduleItem[] | null>(null);
  const [form, setForm] = useState({ style: null as string | null, hall: null as string | null, teacher: null as string | null, weekday: null as string | null, time: '19:00', capacity: '12' });
  const [msg, setMsg] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('class_templates')
      .select('id, weekday, start_time, capacity, styles(name), halls(name), profiles(first_name, last_name)')
      .eq('active', true)
      .order('weekday')
      .order('start_time');
    setTemplates((data ?? []) as unknown as TemplateRow[]);
    setSessions(await loadSchedule(0, 14));
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const weekdays = t('weekdays', { returnObjects: true }) as string[];

  const addTemplate = async () => {
    if (!form.style || !form.hall || !form.teacher || form.weekday === null || !/^\d{1,2}:\d{2}$/.test(form.time)) {
      return setMsg({ text: t('admin.fillAll'), tone: 'error' });
    }
    setBusy(true);
    const { error } = await supabase.from('class_templates').insert({
      style_id: form.style, hall_id: form.hall, teacher_id: form.teacher,
      weekday: Number(form.weekday), start_time: form.time, capacity: Number(form.capacity) || 12,
    });
    setBusy(false);
    setMsg(error ? { text: errorText(error.message), tone: 'error' } : { text: t('admin.saved'), tone: 'success' });
    if (!error) await load();
  };

  const cancelSession = async (id: string) => {
    setBusy(true);
    const { data, error } = await supabase.rpc('cancel_session', { p_session_id: id, p_reason: reason || null });
    setBusy(false);
    setConfirmId(null);
    setReason('');
    setMsg(error ? { text: errorText(error.message), tone: 'error' } : { text: t('admin.cancelledN', { count: data as number }), tone: 'success' });
    await load();
  };

  return (
    <Screen>
      <Title>{t('admin.schedule')}</Title>
      <Banner text={msg?.text ?? null} tone={msg?.tone} />

      <Subtitle>{t('admin.templates')}</Subtitle>
      <Card>
        {templates.length === 0 && <Muted>{t('common.none')}</Muted>}
        {templates.map((tp) => (
          <Text key={tp.id} style={{ color: colors.text }}>
            {weekdays[tp.weekday]} {tp.start_time.slice(0, 5)} · {tp.styles.name} · {tp.halls.name}
            {tp.profiles ? ` · ${personName(tp.profiles)}` : ''} · {tp.capacity}
          </Text>
        ))}
      </Card>

      <Subtitle>{t('admin.addTemplate')}</Subtitle>
      <Card>
        <Muted>{t('admin.style')}</Muted>
        <Chips options={ref.styles.map((s) => ({ value: s.id, label: s.name }))} value={form.style} onChange={(v) => setForm({ ...form, style: v })} testIDPrefix="tpl-style" />
        <Muted>{t('admin.hall')}</Muted>
        <Chips options={ref.halls.map((h) => ({ value: h.id, label: h.name }))} value={form.hall} onChange={(v) => setForm({ ...form, hall: v })} testIDPrefix="tpl-hall" />
        <Muted>{t('admin.teacher')}</Muted>
        <Chips options={ref.teachers.map((p) => ({ value: p.id, label: personName(p) }))} value={form.teacher} onChange={(v) => setForm({ ...form, teacher: v })} testIDPrefix="tpl-teacher" />
        <Muted>{t('admin.weekday')}</Muted>
        <Chips options={weekdays.map((d, i) => ({ value: String(i), label: d }))} value={form.weekday} onChange={(v) => setForm({ ...form, weekday: v })} testIDPrefix="tpl-day" />
        <Field label={t('admin.time')} value={form.time} onChangeText={(v) => setForm({ ...form, time: v })} testID="tpl-time" />
        <Field label={t('admin.capacity')} value={form.capacity} onChangeText={(v) => setForm({ ...form, capacity: v })} keyboardType="number-pad" />
        <Button label={t('common.add')} onPress={addTemplate} busy={busy} testID="tpl-add" />
      </Card>

      <Subtitle>{t('admin.upcoming')}</Subtitle>
      {!sessions ? (
        <Loading />
      ) : (
        <SessionList
          items={sessions}
          extra={(s) =>
            s.status === 'cancelled' ? null : confirmId === s.id ? (
              <>
                <Muted>{t('admin.cancelConfirm')}</Muted>
                <Field label={t('admin.cancelReason')} value={reason} onChangeText={setReason} />
                <Button label={t('common.confirm')} variant="danger" onPress={() => cancelSession(s.id)} busy={busy} testID="confirm-cancel-class" />
                <Button label={t('common.back')} variant="ghost" onPress={() => setConfirmId(null)} />
              </>
            ) : (
              <Button label={t('admin.cancelClass')} variant="ghost" onPress={() => setConfirmId(s.id)} testID="cancel-class" />
            )
          }
        />
      )}
    </Screen>
  );
}
