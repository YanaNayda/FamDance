// A02 Расписание: «Эта неделя» (конкретные даты, замены, отмены, аренда) и
// «Шаблон недели» (обычное расписание, повторяется каждую неделю) + A03 изменение занятия.
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';

import { FAM } from '@/constants/fam';
import { TEMPLATE, type ClassSession, type DayKey, type Hall, type TemplateClass } from '@/features/admin/mock-data';
import { NotificationsButton } from '@/features/admin/notifications';
import { useAdmin } from '@/features/admin/store';
import { Badge, Button, Chip, Header, Icon, Screen, Segmented, Sheet, s, type IconName } from '@/features/admin/ui';
import { useI18n } from '@/i18n';

type Mode = 'week' | 'template';
type Action = 'replace' | 'move' | 'cancel';
const DAYS: DayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri'];
const hallColor = (h: Hall) => (h === 'BY' ? FAM.hallBY : FAM.hallPT);

export default function AdminSchedule() {
  const { t } = useI18n();
  const { sessions } = useAdmin();
  const [mode, setMode] = useState<Mode>('week');
  const [hall, setHall] = useState<Hall | 'all'>('all');
  const [editing, setEditing] = useState<ClassSession | null>(null);

  const byHall = <T extends { hall: Hall }>(list: T[]) => list.filter((x) => hall === 'all' || x.hall === hall);

  const weekGroups = useMemo(() => {
    const groups = new Map<string, ClassSession[]>();
    for (const x of byHall(sessions)) {
      const key = `${x.day}|${x.date}`;
      groups.set(key, [...(groups.get(key) ?? []), x]);
    }
    return [...groups.entries()];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessions, hall]);

  const templateGroups = useMemo(
    () => DAYS.map((d) => [d, byHall(TEMPLATE).filter((x) => x.day === d)] as const).filter(([, l]) => l.length > 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hall],
  );

  return (
    <Screen>
      <Header title={t('tabs.schedule')} over={mode === 'week' ? t('schedule.week') : t('schedule.template')} right={<NotificationsButton />} />
      <ScrollView contentContainerStyle={s.content}>
        <Segmented value={mode} onChange={setMode} options={[{ key: 'week', label: t('schedule.thisWeek') }, { key: 'template', label: t('schedule.template') }]} />

        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Chip label={t('common.all')} active={hall === 'all'} onPress={() => setHall('all')} />
          <Chip label={t('hall.BY')} dot={FAM.hallBY} active={hall === 'BY'} onPress={() => setHall('BY')} />
          <Chip label={t('hall.PT')} dot={FAM.hallPT} active={hall === 'PT'} onPress={() => setHall('PT')} />
        </View>

        {mode === 'week'
          ? weekGroups.map(([key, list]) => {
              const [day, date] = key.split('|');
              return (
                <View key={key} style={{ gap: 8 }}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: FAM.muted }}>{t(`day.${day as DayKey}`)} {date}</Text>
                  {list.map((x) => (
                    <SessionRow key={x.id} x={x} onPress={() => !x.isRental && x.status !== 'cancelled' && setEditing(x)} />
                  ))}
                </View>
              );
            })
          : (
            <>
              <Text style={s.sub}>{t('schedule.templateHint')}</Text>
              {templateGroups.map(([day, list]) => (
                <View key={day} style={{ gap: 8 }}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: FAM.muted }}>{t(`day.${day}`)}</Text>
                  {list.map((x) => <TemplateRow key={x.id} x={x} />)}
                </View>
              ))}
            </>
          )}
      </ScrollView>

      <ChangeSheet session={editing} onClose={() => setEditing(null)} />
    </Screen>
  );
}

function TemplateRow({ x }: { x: TemplateClass }) {
  const { t } = useI18n();
  const { teacherName } = useAdmin();
  return (
    <View style={[s.listItem, { alignItems: 'flex-start' }]}>
      <Text style={{ width: 44, fontSize: 14, fontWeight: '600', color: FAM.text }}>{x.time}</Text>
      <View style={{ width: 4, height: 38, borderRadius: 2, backgroundColor: hallColor(x.hall) }} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: FAM.text }}>{x.style} · {t(`hall.${x.hall}`)}</Text>
        <Text style={[s.sub, { fontSize: 12 }]}>{teacherName(x.teacher)} · {t('schedule.capacity', { n: x.capacity })}</Text>
      </View>
      <Icon name="edit" color={FAM.muted} size={18} />
    </View>
  );
}

function SessionRow({ x, onPress }: { x: ClassSession; onPress: () => void }) {
  const { t } = useI18n();
  const { rules, teacherName } = useAdmin();
  const off = x.status === 'cancelled';
  const color = x.isRental ? FAM.rental : hallColor(x.hall);
  const title = x.isRental ? t('schedule.rental') : `${x.style} · ${t(`hall.${x.hall}`)}`;
  const sub = x.isRental
    ? `${t(`hall.${x.hall}`)} · ${t('schedule.rentalNote')}`
    : `${teacherName(x.teacher)}${x.replacedTeacher ? ' ' + t('schedule.instead', { name: teacherName(x.replacedTeacher) }) : ''} · ${x.booked}/${x.capacity}`;
  return (
    <Pressable onPress={onPress} style={[s.listItem, { alignItems: 'flex-start', backgroundColor: off ? FAM.line : FAM.surface }]}>
      <View style={{ width: 44 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: FAM.text }}>{x.time}</Text>
        {x.end ? <Text style={[s.sub, { fontSize: 11 }]}>{x.end}</Text> : null}
      </View>
      <View style={{ width: 4, height: 44, borderRadius: 2, backgroundColor: color }} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: off ? FAM.muted : FAM.text }}>{title}</Text>
        <Text style={[s.sub, { fontSize: 12 }]}>{sub}</Text>
        {x.replacedTeacher && !off ? <Badge label={t('schedule.replaced')} tone="warning" /> : null}
        {off ? <Badge label={t('schedule.cancelled', { n: x.booked, k: rules.studioCancelBonusLessons })} tone="danger" /> : null}
        {x.status === 'moved' ? <Badge label={t('schedule.moved')} tone="primary" /> : null}
        {x.isRental ? <Badge label={t('schedule.blocksHall')} tone="muted" /> : null}
      </View>
      {!x.isRental && !off ? <Icon name="edit" color={FAM.muted} size={18} /> : null}
    </Pressable>
  );
}

// A03: заменить тренера / перенести / отменить
function ChangeSheet({ session, onClose }: { session: ClassSession | null; onClose: () => void }) {
  const { t } = useI18n();
  const { rules, teachers, teacherName, cancelSession, moveSession, replaceTeacher } = useAdmin();
  const [action, setAction] = useState<Action>('cancel');
  const [teacher, setTeacher] = useState<string | null>(null);
  const [push, setPush] = useState(true);
  if (!session) return null;

  const cls = `${session.style} ${session.time}`;
  const others = teachers.filter((x) => x.id !== session.teacher);
  const options: { key: Action; icon: IconName; title: string; sub: string }[] = [
    { key: 'replace', icon: 'swap', title: t('change.replace'), sub: t('change.replaceSub') },
    { key: 'move', icon: 'clock', title: t('change.move'), sub: t('change.moveSub') },
    { key: 'cancel', icon: 'x', title: t('change.cancel'), sub: t('change.cancelSub', { n: session.booked, k: rules.studioCancelBonusLessons, d: rules.studioCancelExtendDays }) },
  ];

  function confirm() {
    if (!session) return;
    if (action === 'cancel') cancelSession(session.id, push, cls);
    if (action === 'move') moveSession(session.id, push, cls);
    if (action === 'replace') {
      if (!teacher) return;
      replaceTeacher(session.id, teacher, push, cls, teacherName(teacher));
    }
    setTeacher(null);
    onClose();
  }

  const label = action === 'cancel' ? t('change.confirmCancel') : action === 'move' ? t('change.confirmMove') : t('change.confirmReplace');

  return (
    <Sheet visible onClose={onClose} title={`${session.style} · ${session.time}`} sub={`${t(`hall.${session.hall}`)} · ${t(`day.${session.day}`)} ${session.date} · ${t('change.booked', { n: session.booked })}`}>
      {options.map((o) => {
        const on = action === o.key;
        return (
          <Pressable key={o.key} onPress={() => setAction(o.key)}
            style={[s.row, { alignItems: 'flex-start', padding: 12, borderRadius: 14, borderWidth: 1, borderColor: on ? FAM.primary : FAM.line, backgroundColor: on ? FAM.brand : FAM.surface }]}>
            <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: on ? 7 : 1.5, borderColor: on ? FAM.primary : FAM.lilac }} />
            <Icon name={o.icon} color={on ? FAM.primary : FAM.muted} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontSize: 15, fontWeight: '600', color: FAM.text }}>{o.title}</Text>
              <Text style={[s.sub, { fontSize: 12 }]}>{o.sub}</Text>
            </View>
          </Pressable>
        );
      })}

      {action === 'replace' ? (
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {others.map((x) => <Chip key={x.id} label={x.name} active={teacher === x.id} onPress={() => setTeacher(x.id)} />)}
        </View>
      ) : null}

      <View style={[s.row, { paddingVertical: 4 }]}>
        <Icon name="bell" />
        <Text style={{ flex: 1, fontSize: 14, color: FAM.text }}>{t('change.push')}</Text>
        <Switch value={push} onValueChange={setPush} trackColor={{ true: FAM.primary }} />
      </View>

      <Button label={label} kind={action === 'cancel' ? 'danger' : 'primary'} onPress={confirm} disabled={action === 'replace' && !teacher} />
    </Sheet>
  );
}
