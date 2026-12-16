// A01 Обзор: кто вошёл, выручка, цифры дня и «Требует внимания» — каждый пункт открывается.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { FAM, type FamColor } from '@/constants/fam';
import { FREEZE_STUDENT_ID, OVERVIEW, SMS_TODAY, UNMARKED_CLASS } from '@/features/admin/mock-data';
import { NotificationsButton } from '@/features/admin/notifications';
import { useAdmin } from '@/features/admin/store';
import { Avatar, Badge, Button, Card, Header, Icon, RoundButton, Screen, Sheet, s, type IconName } from '@/features/admin/ui';
import { useI18n } from '@/i18n';

const shekel = (n: number) => '₪' + n.toLocaleString('en-US');
type Open = 'freeze' | 'unmarked' | 'sms' | null;

export default function AdminOverview() {
  const { t, pick } = useI18n();
  const { profile, students, resolved } = useAdmin();
  const [open, setOpen] = useState<Open>(null);
  const o = OVERVIEW;
  const freezeStudent = students.find((x) => x.id === FREEZE_STUDENT_ID)!;
  const expiringCount = students.filter((x) => x.expiring).length;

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
        {/* Выручка */}
        <View style={{ backgroundColor: FAM.primary, borderRadius: 22, padding: 18, gap: 8 }}>
          <Text style={{ fontSize: 11, fontWeight: '600', color: FAM.lilac }}>{t('overview.revenue')}</Text>
          <Text style={{ fontSize: 34, fontWeight: '700', color: FAM.white }}>{shekel(o.revenue.total)}</Text>
          <View style={s.row}>
            <HallRevenue color={FAM.hallBY} name={t('hall.BY')} value={shekel(o.revenue.BY)} />
            <HallRevenue color={FAM.hallPT} name={t('hall.PT')} value={shekel(o.revenue.PT)} />
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Kpi value={o.activeMemberships} label={t('overview.activeMemberships')} />
          <Kpi value={o.classesToday} label={t('overview.classesToday')} />
          <Kpi value={o.bookedToday} label={t('overview.bookedToday')} />
        </View>

        <Text style={s.section}>{t('overview.attention')}</Text>
        {!resolved.freeze && (
          <AlertRow icon="snow" tone="primary" text={t('alert.freeze', { name: pick(freezeStudent.name) })} action={t('alert.review')} onPress={() => setOpen('freeze')} />
        )}
        <AlertRow icon="clock" tone="warning" text={t('alert.expiring', { n: expiringCount })} onPress={() => router.push({ pathname: '/admin/students', params: { filter: 'expiring' } })} />
        {!resolved.unmarked && <AlertRow icon="alert" tone="danger" text={t('alert.unmarked')} onPress={() => setOpen('unmarked')} />}
        {!resolved.sms && <AlertRow icon="send" tone="success" text={t('alert.sms')} onPress={() => setOpen('sms')} />}
      </ScrollView>

      <FreezeSheet visible={open === 'freeze'} onClose={() => setOpen(null)} />
      <UnmarkedSheet visible={open === 'unmarked'} onClose={() => setOpen(null)} />
      <SmsSheet visible={open === 'sms'} onClose={() => setOpen(null)} />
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

// Запрос на заморозку: одобрить / отклонить
function FreezeSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t, pick } = useI18n();
  const { students, resolveFreeze } = useAdmin();
  const st = students.find((x) => x.id === FREEZE_STUDENT_ID)!;
  const decide = (ok: boolean) => { resolveFreeze(ok, pick(st.name)); onClose(); };
  return (
    <Sheet visible={visible} onClose={onClose} title={t('freeze.title')} sub={`${pick(st.name)} · ${st.phone}`}>
      <Card><Text style={{ fontSize: 14, color: FAM.text, lineHeight: 21 }}>{t('freeze.details')}</Text></Card>
      <Button label={t('freeze.approve')} onPress={() => decide(true)} />
      <Button label={t('freeze.decline')} kind="secondary" onPress={() => decide(false)} />
    </Sheet>
  );
}

// Неотмеченное занятие: пришла / не пришла
function UnmarkedSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t, pick } = useI18n();
  const { students, saveAttendance } = useAdmin();
  const [came, setCame] = useState<Record<string, boolean>>(() => Object.fromEntries(UNMARKED_CLASS.studentIds.map((id) => [id, true])));
  const list = UNMARKED_CLASS.studentIds.map((id) => students.find((x) => x.id === id)!).filter(Boolean);
  const save = () => { saveAttendance(UNMARKED_CLASS.label, Object.values(came).filter(Boolean).length); onClose(); };
  return (
    <Sheet visible={visible} onClose={onClose} title={t('mark.title')} sub={UNMARKED_CLASS.label}>
      {list.map((st) => {
        const yes = came[st.id];
        return (
          <Pressable key={st.id} onPress={() => setCame((c) => ({ ...c, [st.id]: !c[st.id] }))} style={[s.listItem, { backgroundColor: FAM.bg }]}>
            <Avatar initials={st.initials} color={st.hall === 'BY' ? FAM.hallBY : FAM.lilac} size={34} />
            <Text style={{ flex: 1, fontSize: 15, color: FAM.text }}>{pick(st.name)}</Text>
            <Badge label={yes ? t('mark.came') : t('mark.missed')} tone={yes ? 'success' : 'danger'} />
          </Pressable>
        );
      })}
      <Button label={t('mark.save')} onPress={save} />
    </Sheet>
  );
}

// Авто-SMS: кому уйдёт сегодня
function SmsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t, pick } = useI18n();
  const { students, sendSms } = useAdmin();
  const send = () => { sendSms(SMS_TODAY.length); onClose(); };
  return (
    <Sheet visible={visible} onClose={onClose} title={t('sms.title')}>
      {SMS_TODAY.map(({ studentId, kind }) => {
        const st = students.find((x) => x.id === studentId)!;
        return (
          <View key={studentId} style={[s.listItem, { backgroundColor: FAM.bg }]}>
            <Avatar initials={st.initials} color={st.hall === 'BY' ? FAM.hallBY : FAM.lilac} size={34} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, color: FAM.text }}>{pick(st.name)}</Text>
              <Text style={[s.sub, { fontSize: 12 }]}>{st.phone}</Text>
            </View>
            <Badge label={kind === 'birthday' ? t('sms.birthday') : t('sms.miss')} tone={kind === 'birthday' ? 'success' : 'primary'} />
          </View>
        );
      })}
      <Button label={t('sms.send')} onPress={send} />
    </Sheet>
  );
}

function HallRevenue({ color, name, value }: { color: string; name: string; value: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
        <Text style={{ fontSize: 12, color: FAM.lilac }}>{name}</Text>
      </View>
      <Text style={{ fontSize: 16, fontWeight: '600', color: FAM.white }}>{value}</Text>
    </View>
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
