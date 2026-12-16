// Карточка ученицы (A05/A06): абонементы, исправление баланса, заморозка,
// отметка «старый прайс» и ручное добавление абонемента (оплата Bit/PayBox/перевод/наличные).
// Права из спецификации: всё это — только администратор.
import { useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';

import { FAM, type FamColor } from '@/constants/fam';
import { membershipPrice } from '@/constants/studio-rules';
import { useI18n } from '@/i18n';
import type { TKey } from '@/i18n/translations';

import { activeMembership, hasNoMembership, isExpiring, type Membership, type Student } from './mock-data';
import { useAdmin, type PaymentMethod } from './store';
import { Avatar, Badge, Button, Card, Chip, Icon, Sheet, s } from './ui';

type T = (key: TKey, vars?: Record<string, string | number>) => string;

// Короткая строка и метка для списка учениц — считаются из абонементов
export function studentSummary(st: Student, t: T): { info: string; badge?: { label: string; tone: FamColor } } {
  const m = activeMembership(st);
  let info: string;
  if (m) {
    const abbr = m.style.split(/[\s-]+/).map((w) => w[0]).join('').toUpperCase();
    info = `${abbr} ${m.plan} · ${t('student.left', { n: m.lessonsLeft })} · ${t('student.days', { n: m.daysLeft })}`;
    if (m.frozenDays) info += ` · ${t('student.frozen', { n: m.frozenDays })}`;
  } else if (st.trialBooked) info = t('student.trialBooked');
  else info = t('student.lastVisit', { n: st.lastVisitDays ?? 0 });

  let badge: { label: string; tone: FamColor } | undefined;
  if (st.freezeRequest) badge = { label: t('badge.freezeReq'), tone: 'primary' };
  else if (m?.frozenDays) badge = { label: t('badge.frozen'), tone: 'lilac' };
  else if (isExpiring(st)) badge = { label: t('badge.expiring'), tone: 'warning' };
  else if (st.trialBooked) badge = { label: t('badge.trial'), tone: 'primary' };
  else if (hasNoMembership(st)) badge = { label: t('badge.noPlan'), tone: 'danger' };
  else if (st.veteran) badge = { label: t('badge.veteran'), tone: 'success' };
  return { info, badge };
}

export function StudentCard({ studentId, onClose }: { studentId: string; onClose: () => void }) {
  const { t, pick } = useI18n();
  const { students, setVeteran, setBalance, freezeMembership, rules, hallName } = useAdmin();
  const st = students.find((x) => x.id === studentId);
  const [adding, setAdding] = useState(false);
  if (!st) return null;
  const name = pick(st.name);

  return (
    <Sheet visible onClose={onClose} title={name} sub={st.phone}>
      <View style={[s.row]}>
        <Avatar initials={st.initials} color={FAM.lilac} size={44} />
        <Text style={[s.sub, { flex: 1, color: FAM.text }]}>{t('card.veteran')}</Text>
        <Switch value={st.veteran} onValueChange={(v) => setVeteran(st.id, v)} trackColor={{ true: FAM.primary }} />
      </View>

      {st.freezeRequest ? (
        <Badge label={t('freeze.request', { n: st.freezeRequest.days, reason: t(`freeze.reason.${st.freezeRequest.reason}`) })} tone="primary" />
      ) : null}

      <Text style={s.section}>{t('card.memberships')}</Text>
      {st.memberships.length === 0 ? <Text style={s.sub}>{t('card.none')}</Text> : null}
      {st.memberships.map((m) => (
        <MembershipRow key={m.id} m={m} hall={pick(hallName(m.hall))}
          onBalance={(n) => setBalance(st.id, m.id, n, name)}
          onFreeze={() => freezeMembership(st.id, m.id, st.freezeRequest?.days ?? rules.freezeMaxDays, name)}
          canFreeze={m.plan === 4 && !m.frozenDays}
        />
      ))}

      {adding ? <AddMembership student={st} onDone={() => setAdding(false)} /> : (
        <Button label={t('card.addMembership')} kind="secondary" onPress={() => setAdding(true)} />
      )}
    </Sheet>
  );
}

function MembershipRow({ m, hall, onBalance, onFreeze, canFreeze }: { m: Membership; hall: string; onBalance: (n: number) => void; onFreeze: () => void; canFreeze: boolean }) {
  const { t } = useI18n();
  const btn = { width: 30, height: 30, borderRadius: 15, backgroundColor: FAM.surface, alignItems: 'center' as const, justifyContent: 'center' as const };
  return (
    <Card style={{ backgroundColor: FAM.bg, shadowOpacity: 0, gap: 8 }}>
      <Text style={{ fontSize: 15, fontWeight: '600', color: FAM.text }}>{m.style} · {m.plan} · {hall}</Text>
      <Text style={s.sub}>{t('card.validity', { n: m.daysLeft })}{m.frozenDays ? ` · ${t('student.frozen', { n: m.frozenDays })}` : ''}</Text>
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <Text style={[s.sub, { color: FAM.text }]}>{t('card.balance')}</Text>
        <View style={[s.row, { gap: 8 }]}>
          <Pressable style={btn} onPress={() => onBalance(m.lessonsLeft - 1)}><Icon name="minus" size={16} /></Pressable>
          <Text style={{ minWidth: 24, textAlign: 'center', fontSize: 16, fontWeight: '700', color: FAM.text }}>{m.lessonsLeft}</Text>
          <Pressable style={btn} onPress={() => onBalance(m.lessonsLeft + 1)}><Icon name="plus" size={16} /></Pressable>
        </View>
      </View>
      {canFreeze ? (
        <Pressable onPress={onFreeze} style={[s.row, { gap: 6 }]}>
          <Icon name="snow" size={18} />
          <Text style={{ color: FAM.primary, fontWeight: '600' }}>{t('card.freeze')}</Text>
        </Pressable>
      ) : m.plan === 8 ? <Text style={[s.sub, { fontSize: 11 }]}>{t('card.freezeOnly4')}</Text> : null}
    </Card>
  );
}

function AddMembership({ student, onDone }: { student: Student; onDone: () => void }) {
  const { t, pick } = useI18n();
  const { styles, halls, businesses, prices, addMembership } = useAdmin();
  const [plan, setPlan] = useState<4 | 8>(8);
  const [style, setStyle] = useState(styles[0]);
  const [hall, setHall] = useState(student.hall);
  const [method, setMethod] = useState<PaymentMethod>('cash');

  // Скидка на второй стиль — если есть активный абонемент на ДРУГОЙ стиль
  const other = student.memberships.find((m) => m.lessonsLeft > 0 && m.daysLeft > 0 && m.style !== style);
  const price = membershipPrice(prices, student.veteran, plan, other ? { firstPlan: other.plan } : null);
  const business = businesses.find((b) => b.id === halls.find((h) => h.id === hall)?.business);

  return (
    <Card style={{ gap: 10 }}>
      <Text style={s.section}>{t('card.addMembership')}</Text>
      <Text style={[s.sub, { fontSize: 12 }]}>{t('card.plan')}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {([8, 4] as const).map((p) => <Chip key={p} label={String(p)} active={plan === p} onPress={() => setPlan(p)} />)}
      </View>
      <Text style={[s.sub, { fontSize: 12 }]}>{t('card.style')}</Text>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {styles.map((x) => <Chip key={x} label={x} active={style === x} onPress={() => setStyle(x)} />)}
      </View>
      <Text style={[s.sub, { fontSize: 12 }]}>{t('card.hall')}</Text>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {halls.map((h) => <Chip key={h.id} label={pick(h.name)} dot={h.color} active={hall === h.id} onPress={() => setHall(h.id)} />)}
      </View>
      <Text style={[s.sub, { fontSize: 12 }]}>{t('card.payment')}</Text>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {(['cash', 'bit', 'paybox', 'bank'] as const).map((p) => <Chip key={p} label={t(`pay.${p}`)} active={method === p} onPress={() => setMethod(p)} />)}
      </View>
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <Text style={s.sub}>{t('card.price')}{other ? ` · ${t('card.secondDiscount')}` : ''}</Text>
        <Text style={{ fontSize: 22, fontWeight: '700', color: FAM.primary }}>₪{price}</Text>
      </View>
      {business ? <Text style={[s.sub, { fontSize: 12 }]}>{t('card.to', { name: business.name })}</Text> : null}
      <Button label={t('card.add')} onPress={() => { addMembership(student.id, { style, hall, plan }, price, method, t(`pay.${method}`), pick(student.name)); onDone(); }} />
    </Card>
  );
}
