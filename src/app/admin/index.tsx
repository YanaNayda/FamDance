// A01 Обзор: кто вошёл, выручка по залам, цифры дня, «Требует внимания» и сообщение ученицам.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { FAM, type FamColor } from '@/constants/fam';
import { activeMembership, isExpiring, OVERVIEW, UNMARKED_CLASS, type HallId } from '@/features/admin/mock-data';
import { NotificationsButton } from '@/features/admin/notifications';
import { useAdmin } from '@/features/admin/store';
import { StudentCard } from '@/features/admin/student-card';
import { Avatar, Badge, Button, Card, Chip, Header, Icon, RoundButton, Screen, Sheet, s, type IconName } from '@/features/admin/ui';
import { useI18n } from '@/i18n';

const shekel = (n: number) => '₪' + n.toLocaleString('en-US');
type Open = 'freeze' | 'unmarked' | 'announce' | null;

export default function AdminOverview() {
  const { t, pick } = useI18n();
  const { profile, students, resolved, halls, revenueByHall, sessions } = useAdmin();
  const [open, setOpen] = useState<Open>(null);
  const freezeStudent = students.find((x) => x.freezeRequest);
  const expiringCount = students.filter(isExpiring).length;
  const activeCount = students.filter((x) => activeMembership(x)).length;
  const total = halls.reduce((sum, h) => sum + (revenueByHall[h.id] ?? 0), 0);

  return (
    <Screen>
      <Header
        title={profile.studioName}
        over={`${t('admin.role')}: ${profile.adminName} · ${t('overview.date')}`}
        right={<>
          <RoundButton icon="globe" onPress={() => router.push('/admin/settings')} />
          <NotificationsButton />
        </>}
      />
      <ScrollView contentContainerStyle={s.content}>
        <View style={{ backgroundColor: FAM.primary, borderRadius: 22, padding: 18, gap: 8 }}>
          <Text style={{ fontSize: 11, fontWeight: '600', color: FAM.lilac }}>{t('overview.revenue')}</Text>
          <Text style={{ fontSize: 34, fontWeight: '700', color: FAM.white }}>{shekel(total)}</Text>
          <View style={[s.row, { flexWrap: 'wrap' }]}>
            {halls.map((h) => (
              <View key={h.id} style={{ flex: 1, minWidth: 120, gap: 2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: h.color }} />
                  <Text style={{ fontSize: 12, color: FAM.lilac }}>{pick(h.name)}</Text>
                </View>
                <Text style={{ fontSize: 16, fontWeight: '600', color: FAM.white }}>{shekel(revenueByHall[h.id] ?? 0)}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Kpi value={activeCount} label={t('overview.activeMemberships')} />
          <Kpi value={sessions.filter((x) => x.date === new Date().getDate() && x.status !== 'cancelled').length || OVERVIEW.classesToday} label={t('overview.classesToday')} />
          <Kpi value={sessions.filter((x) => x.date === new Date().getDate()).reduce((n, x) => n + x.booked, 0) || OVERVIEW.bookedToday} label={t('overview.bookedToday')} />
        </View>

        <Button label={t('announce.button')} kind="secondary" onPress={() => setOpen('announce')} />

        <Text style={s.section}>{t('overview.attention')}</Text>
        {freezeStudent?.freezeRequest ? (
          <AlertRow icon="snow" tone="primary" text={t('alert.freeze', { name: pick(freezeStudent.name) })} action={t('alert.review')} onPress={() => setOpen('freeze')} />
        ) : null}
        {expiringCount > 0 ? (
          <AlertRow icon="clock" tone="warning" text={t('alert.expiring', { n: expiringCount })} onPress={() => router.push({ pathname: '/admin/students', params: { filter: 'expiring' } })} />
        ) : null}
        {!resolved.unmarked ? <AlertRow icon="alert" tone="danger" text={t('alert.unmarked')} onPress={() => setOpen('unmarked')} /> : null}
      </ScrollView>

      {open === 'freeze' && freezeStudent ? <FreezeSheet studentId={freezeStudent.id} onClose={() => setOpen(null)} /> : null}
      <UnmarkedSheet visible={open === 'unmarked'} onClose={() => setOpen(null)} />
      <AnnounceSheet visible={open === 'announce'} onClose={() => setOpen(null)} />
    </Screen>
  );
}

function AlertRow({ icon, tone, text, action, onPress }: { icon: IconName; tone: FamColor; text: string; action?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.listItem, pressed && { opacity: 0.7 }]}>
      <View style={{ width: 34, height: 34, borderRadius: 12, backgroundColor: FAM.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} color={FAM[tone]} size={18} />
      </View>
      <Text style={{ flex: 1, fontSize: 13, fontWeight: '500', color: FAM.text }}>{text}</Text>
      {action ? <Badge label={action} tone="primary" /> : <Icon name="chev" color={FAM.muted} size={18} />}
    </Pressable>
  );
}

// Запрос на заморозку: детали из абонемента + одобрить / отклонить
function FreezeSheet({ studentId, onClose }: { studentId: string; onClose: () => void }) {
  const { t, pick } = useI18n();
  const { students, resolveFreeze, rules, hallName } = useAdmin();
  const [card, setCard] = useState(false);
  const st = students.find((x) => x.id === studentId)!;
  const m = st.memberships.find((x) => x.id === st.freezeRequest?.membershipId) ?? st.memberships[0];
  const req = st.freezeRequest;
  const decide = (ok: boolean) => { resolveFreeze(st.id, ok, pick(st.name)); onClose(); };
  if (card) return <StudentCard studentId={st.id} onClose={onClose} />;
  return (
    <Sheet visible onClose={onClose} title={t('freeze.title')} sub={`${pick(st.name)} · ${st.phone}`}>
      <Card>
        {m ? <Text style={{ fontSize: 15, fontWeight: '600', color: FAM.text }}>{m.style} · {m.plan} · {pick(hallName(m.hall))}</Text> : null}
        {m ? <Text style={s.sub}>{t('student.left', { n: m.lessonsLeft })} · {t('card.validity', { n: m.daysLeft })}</Text> : null}
        {req ? <Text style={{ fontSize: 14, color: FAM.text }}>{t('freeze.request', { n: Math.min(req.days, rules.freezeMaxDays), reason: t(`freeze.reason.${req.reason}`) })}</Text> : null}
        {m && m.plan !== 4 ? <Text style={{ color: FAM.danger, fontSize: 12 }}>{t('card.freezeOnly4')}</Text> : null}
      </Card>
      <Button label={t('freeze.approve')} onPress={() => decide(true)} disabled={!!m && m.plan !== 4} />
      <Button label={t('freeze.decline')} kind="secondary" onPress={() => decide(false)} />
      <Pressable onPress={() => setCard(true)} style={{ alignItems: 'center', paddingVertical: 4 }}>
        <Text style={{ color: FAM.primary, fontWeight: '600' }}>{pick(st.name)} →</Text>
      </Pressable>
    </Sheet>
  );
}

// Неотмеченное занятие: пришла / не пришла
function UnmarkedSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t, pick } = useI18n();
  const { students, saveAttendance, hallColor } = useAdmin();
  const [came, setCame] = useState<Record<string, boolean>>(() => Object.fromEntries(UNMARKED_CLASS.studentIds.map((id) => [id, true])));
  const list = UNMARKED_CLASS.studentIds.map((id) => students.find((x) => x.id === id)).filter((x) => !!x);
  const save = () => { saveAttendance(UNMARKED_CLASS.label, Object.values(came).filter(Boolean).length); onClose(); };
  return (
    <Sheet visible={visible} onClose={onClose} title={t('mark.title')} sub={UNMARKED_CLASS.label}>
      {list.map((st) => {
        const yes = came[st.id];
        return (
          <Pressable key={st.id} onPress={() => setCame((c) => ({ ...c, [st.id]: !c[st.id] }))} style={[s.listItem, { backgroundColor: FAM.bg }]}>
            <Avatar initials={st.initials} color={hallColor(st.hall)} size={34} />
            <Text style={{ flex: 1, fontSize: 15, color: FAM.text }}>{pick(st.name)}</Text>
            <Badge label={yes ? t('mark.came') : t('mark.missed')} tone={yes ? 'success' : 'danger'} />
          </Pressable>
        );
      })}
      <Button label={t('mark.save')} onPress={save} />
    </Sheet>
  );
}

// Сообщение ученицам: всем или ученицам одного зала → push
function AnnounceSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t, pick } = useI18n();
  const { students, halls, announce } = useAdmin();
  const [to, setTo] = useState<HallId | 'all'>('all');
  const [text, setText] = useState('');
  const count = students.filter((x) => to === 'all' || x.hall === to).length;
  const send = () => { announce(to, text.trim(), count); setText(''); onClose(); };
  return (
    <Sheet visible={visible} onClose={onClose} title={t('announce.button')}>
      <Text style={[s.sub, { fontSize: 12 }]}>{t('announce.to')}</Text>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Chip label={t('common.all')} active={to === 'all'} onPress={() => setTo('all')} />
        {halls.map((h) => <Chip key={h.id} label={pick(h.name)} dot={h.color} active={to === h.id} onPress={() => setTo(h.id)} />)}
      </View>
      <TextInput value={text} onChangeText={setText} placeholder={t('announce.placeholder')} placeholderTextColor={FAM.lilac} multiline style={[s.input, { minHeight: 90, textAlignVertical: 'top' }]} />
      <Button label={t('announce.send', { n: count })} onPress={send} disabled={!text.trim()} />
    </Sheet>
  );
}

function Kpi({ value, label }: { value: number; label: string }) {
  return (
    <Card style={{ flex: 1, padding: 12, gap: 2 }}>
      <Text style={{ fontSize: 22, fontWeight: '700', color: FAM.text }}>{value}</Text>
      <Text style={[s.sub, { fontSize: 12 }]}>{label}</Text>
    </Card>
  );
}
