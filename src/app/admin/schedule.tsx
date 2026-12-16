// A02 Расписание + A03 Изменение занятия (нижняя панель).
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Switch, Text, View } from 'react-native';

import { FAM } from '@/constants/fam';
import { STUDIO_RULES } from '@/constants/studio-rules';
import { HALL_NAME, SESSIONS, TEACHERS, type ClassSession, type Hall } from '@/features/admin/mock-data';
import { Badge, Button, Chip, Header, Icon, RoundButton, Screen, s, type IconName } from '@/features/admin/ui';

type Mode = 'week' | 'template';
type Action = 'replace' | 'move' | 'cancel';

export default function AdminSchedule() {
  const [sessions, setSessions] = useState<ClassSession[]>(SESSIONS);
  const [mode, setMode] = useState<Mode>('week');
  const [hall, setHall] = useState<Hall | 'all'>('all');
  const [editing, setEditing] = useState<ClassSession | null>(null);

  const byDay = useMemo(() => {
    const list = sessions.filter((x) => hall === 'all' || x.hall === hall);
    const groups = new Map<string, ClassSession[]>();
    for (const x of list) groups.set(x.day, [...(groups.get(x.day) ?? []), x]);
    return [...groups.entries()];
  }, [sessions, hall]);

  // TODO Supabase: заменить на RPC (cancel_class / replace_teacher / move_class),
  // чтобы +1 занятие и продление начислял сервер, а не экран.
  function apply(id: string, change: Partial<ClassSession>) {
    setSessions((prev) => prev.map((x) => (x.id === id ? { ...x, ...change } : x)));
    setEditing(null);
  }

  return (
    <Screen>
      <Header title="Расписание" over="Неделя 14–20 дек" right={<RoundButton icon="plus" />} />
      <ScrollView contentContainerStyle={s.content}>
        {/* Эта неделя / Шаблон недели */}
        <View style={{ flexDirection: 'row', padding: 4, borderRadius: 14, backgroundColor: FAM.surface }}>
          {(['week', 'template'] as const).map((m) => (
            <Pressable key={m} onPress={() => setMode(m)} style={{ flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center', backgroundColor: mode === m ? FAM.primary : 'transparent' }}>
              <Text style={{ fontSize: 13, fontWeight: '500', color: mode === m ? FAM.white : FAM.text }}>
                {m === 'week' ? 'Эта неделя' : 'Шаблон недели'}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="Все" active={hall === 'all'} onPress={() => setHall('all')} />
          <Chip label={HALL_NAME.BY} dot={FAM.hallBY} active={hall === 'BY'} onPress={() => setHall('BY')} />
          <Chip label={HALL_NAME.PT} dot={FAM.hallPT} active={hall === 'PT'} onPress={() => setHall('PT')} />
        </View>

        {byDay.map(([day, list]) => (
          <View key={day} style={{ gap: 8 }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: FAM.muted }}>{day}</Text>
            {list.map((x) => (
              <SessionRow key={x.id} x={x} onPress={() => !x.isRental && x.status !== 'cancelled' && setEditing(x)} />
            ))}
          </View>
        ))}
      </ScrollView>

      <ChangeSheet session={editing} onClose={() => setEditing(null)} onApply={apply} />
    </Screen>
  );
}

function SessionRow({ x, onPress }: { x: ClassSession; onPress: () => void }) {
  const off = x.status === 'cancelled';
  const color = x.isRental ? FAM.rental : FAM[x.hall === 'BY' ? 'hallBY' : 'hallPT'];
  const sub = x.isRental
    ? `${HALL_NAME[x.hall]} · ${x.rentalNote}`
    : `${x.teacher}${x.replacedTeacher ? ` (вместо ${x.replacedTeacher})` : ''} · ${x.booked}/${x.capacity}`;
  return (
    <Pressable onPress={onPress} style={[s.listItem, { alignItems: 'flex-start', backgroundColor: off ? FAM.line : FAM.surface }]}>
      <View style={{ width: 44 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: FAM.text }}>{x.time}</Text>
        {x.end ? <Text style={[s.sub, { fontSize: 11 }]}>{x.end}</Text> : null}
      </View>
      <View style={{ width: 4, height: 44, borderRadius: 2, backgroundColor: color }} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: off ? FAM.muted : FAM.text }}>
          {x.isRental ? x.title : `${x.title} · ${HALL_NAME[x.hall]}`}
        </Text>
        <Text style={[s.sub, { fontSize: 12 }]}>{sub}</Text>
        {x.replacedTeacher && !off ? <Badge label="Замена" tone="warning" /> : null}
        {off ? <Badge label={`Отменено · ${x.booked} × +${STUDIO_RULES.studioCancelBonusLessons}`} tone="danger" /> : null}
        {x.status === 'moved' ? <Badge label="Перенесено" tone="primary" /> : null}
        {x.isRental ? <Badge label="Зал занят" tone="muted" /> : null}
      </View>
      {!x.isRental && !off ? <Icon name="edit" color={FAM.muted} /> : null}
    </Pressable>
  );
}

// A03: заменить тренера / перенести / отменить.
function ChangeSheet({ session, onClose, onApply }: {
  session: ClassSession | null;
  onClose: () => void;
  onApply: (id: string, change: Partial<ClassSession>) => void;
}) {
  const [action, setAction] = useState<Action>('cancel');
  const [teacher, setTeacher] = useState<string | null>(null);
  const [notify, setNotify] = useState(true);
  if (!session) return null;

  const others = TEACHERS.filter((t) => t !== session.teacher);
  const options: { key: Action; icon: IconName; title: string; sub: string }[] = [
    { key: 'replace', icon: 'swap', title: 'Заменить тренера', sub: 'Занятие проходит как обычно. Ученицам придёт уведомление.' },
    { key: 'move', icon: 'clock', title: 'Перенести', sub: 'Записи переносятся вместе с занятием.' },
    {
      key: 'cancel', icon: 'x', title: 'Отменить занятие',
      sub: `${session.booked} ученицам автоматически +${STUDIO_RULES.studioCancelBonusLessons} занятие и +${STUDIO_RULES.studioCancelExtendDays} дней к абонементу.`,
    },
  ];

  function confirm() {
    if (!session) return;
    if (action === 'cancel') onApply(session.id, { status: 'cancelled' });
    if (action === 'move') onApply(session.id, { status: 'moved' });
    if (action === 'replace' && teacher) onApply(session.id, { teacher, replacedTeacher: session.replacedTeacher ?? session.teacher });
  }

  const label = action === 'cancel' ? 'Отменить и уведомить' : action === 'move' ? 'Перенести' : 'Заменить';

  return (
    <Modal transparent animationType="slide" visible onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(28,18,32,0.55)' }} onPress={onClose} />
      <View style={{ backgroundColor: FAM.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, gap: 10, paddingBottom: 36 }}>
        <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: FAM.line }} />
        <Text style={{ fontSize: 20, fontWeight: '700', color: FAM.text }}>{session.title} · {session.time}</Text>
        <Text style={s.sub}>{HALL_NAME[session.hall]} · {session.day} · {session.booked} записей</Text>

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
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {others.map((t) => <Chip key={t} label={t} active={teacher === t} onPress={() => setTeacher(t)} />)}
          </View>
        ) : null}

        <View style={[s.row, { paddingVertical: 4 }]}>
          <Icon name="bell" />
          <Text style={{ flex: 1, fontSize: 14, color: FAM.text }}>Отправить push записавшимся</Text>
          <Switch value={notify} onValueChange={setNotify} trackColor={{ true: FAM.primary }} />
        </View>

        <Button label={label} kind={action === 'cancel' ? 'danger' : 'primary'} onPress={confirm} />
      </View>
    </Modal>
  );
}
