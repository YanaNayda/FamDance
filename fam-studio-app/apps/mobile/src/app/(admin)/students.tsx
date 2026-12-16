import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import { Banner, Button, Card, Chips, Field, Muted, Screen, Subtitle, Title } from '@/components/ui';
import { errorText, fmt } from '@/i18n';
import { personName, useReference } from '@/lib/reference';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

interface Student { id: string; first_name: string | null; last_name: string | null; phone: string | null; is_veteran: boolean }
interface SubRow { id: string; style_name: string; hall_name: string; balance: number; status: string; last_valid_date: string | null; activation_deadline: string }

export default function AdminStudents() {
  const { t } = useTranslation();
  const ref = useReference();
  const [students, setStudents] = useState<Student[]>([]);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Student | null>(null);
  const [subs, setSubs] = useState<SubRow[]>([]);
  const [form, setForm] = useState({ plan: null as string | null, style: null as string | null, hall: null as string | null, note: '' });
  const [msg, setMsg] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);
  const [busy, setBusy] = useState(false);

  const loadStudents = useCallback(async () => {
    const { data } = await supabase.from('profiles').select('id, first_name, last_name, phone, is_veteran').eq('role', 'student').order('first_name');
    setStudents(data ?? []);
  }, []);
  useFocusEffect(useCallback(() => { loadStudents(); }, [loadStudents]));

  const loadSubs = async (id: string) => {
    const { data } = await supabase.from('subscription_status_v').select('*').eq('student_id', id).order('purchased_at', { ascending: false });
    setSubs((data ?? []) as SubRow[]);
  };

  const pick = async (s: Student) => {
    setSelected(s);
    setMsg(null);
    await loadSubs(s.id);
  };

  const add = async () => {
    if (!selected || !form.plan || !form.style || !form.hall) return setMsg({ text: t('admin.fillAll'), tone: 'error' });
    setBusy(true);
    const { error } = await supabase.rpc('add_manual_subscription', {
      p_student_id: selected.id, p_plan_type_id: form.plan, p_style_id: form.style, p_hall_id: form.hall, p_note: form.note || null,
    });
    setBusy(false);
    setMsg(error ? { text: errorText(error.message), tone: 'error' } : { text: t('admin.added'), tone: 'success' });
    if (!error) {
      setForm({ plan: null, style: null, hall: null, note: '' });
      await loadSubs(selected.id);
    }
  };

  const q = query.trim().toLowerCase();
  const visible = students.filter((s) => !q || `${personName(s)} ${s.phone ?? ''}`.toLowerCase().includes(q));

  return (
    <Screen>
      <Title>{t('admin.students')}</Title>
      <Field label={t('admin.search')} value={query} onChangeText={setQuery} testID="student-search" />
      <Card>
        {visible.length === 0 && <Muted>{t('common.none')}</Muted>}
        {visible.map((s) => (
          <Pressable key={s.id} onPress={() => pick(s)} accessibilityRole="button" style={{ minHeight: 40, justifyContent: 'center' }} testID={`student-${personName(s)}`}>
            <Text style={{ color: selected?.id === s.id ? colors.primary : colors.text, fontWeight: selected?.id === s.id ? '700' : '400' }}>
              {personName(s) || '—'} · {s.phone ? `+${s.phone}` : ''}
            </Text>
          </Pressable>
        ))}
      </Card>

      {!selected ? (
        <Muted>{t('admin.pickStudent')}</Muted>
      ) : (
        <>
          <Subtitle>{personName(selected)}</Subtitle>
          {subs.map((s) => (
            <Card key={s.id}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontWeight: '700', color: colors.primary }}>{s.style_name} · {s.hall_name}</Text>
                <Text style={{ color: colors.muted }}>{t(`profile.status.${s.status}`)}</Text>
              </View>
              <Text style={{ color: colors.text }}>
                {t('profile.lessonsLeft', { count: s.balance })}
                {s.last_valid_date ? ` · ${t('profile.validUntil', { date: fmt.date(s.last_valid_date) })}` : ` · ${t('profile.pending', { date: fmt.date(s.activation_deadline) })}`}
              </Text>
            </Card>
          ))}

          <Subtitle>{t('admin.addSubscription')}</Subtitle>
          <Card>
            <Muted>{t('admin.plan')}</Muted>
            <Chips options={ref.plans.map((p) => ({ value: p.id, label: `${p.name} · ₪${p.price}` }))} value={form.plan} onChange={(v) => setForm({ ...form, plan: v })} testIDPrefix="sub-plan" />
            <Muted>{t('admin.style')}</Muted>
            <Chips options={ref.styles.map((s) => ({ value: s.id, label: s.name }))} value={form.style} onChange={(v) => setForm({ ...form, style: v })} testIDPrefix="sub-style" />
            <Muted>{t('admin.hall')}</Muted>
            <Chips options={ref.halls.map((h) => ({ value: h.id, label: h.name }))} value={form.hall} onChange={(v) => setForm({ ...form, hall: v })} testIDPrefix="sub-hall" />
            <Field label={t('admin.note')} value={form.note} onChangeText={(v) => setForm({ ...form, note: v })} />
            <Button label={t('common.add')} onPress={add} busy={busy} testID="sub-add" />
          </Card>
        </>
      )}
      <Banner text={msg?.text ?? null} tone={msg?.tone} />
    </Screen>
  );
}
