// S05 Главная ученицы: абонемент (дни + занятия), бонус, мои занятия
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { FAM } from '@/constants/fam';
import { DEFAULT_RULES } from '@/constants/studio-rules';
import { Badge, Card, Header, ProgressBar, s, Screen } from '@/features/admin/ui';
import { CLASSES, DEMO_STUDENT, hallById, HEELS_HISTORY, teacherName } from '@/features/classes/demo-data';
import { daysUntil, useFormat } from '@/features/classes/format';
import { Line } from '@/features/classes/line';
import { addDays, computeBonus, freeCancelDeadline } from '@/features/classes/rules';
import { useStudent } from '@/features/student/store';
import { useI18n } from '@/i18n';

export default function StudentHome() {
  const { t, pick } = useI18n();
  const f = useFormat();
  const { bookings, subscriptions } = useStudent();
  const [now] = useState(() => new Date());
  const [main, ...others] = subscriptions;
  const bonus = computeBonus(HEELS_HISTORY);
  const myClasses = CLASSES.filter((c) => c.startsAt > now && bookings.includes(c.id));
  const big = { fontSize: 28, fontWeight: '700', color: FAM.white } as const;

  return (
    <Screen>
      <Header title={t('home.hi', { name: pick(DEMO_STUDENT.name).split(' ')[0] })} />
      <ScrollView contentContainerStyle={s.content}>
        {main ? (
          <Card style={{ backgroundColor: FAM.primary }}>
            <View style={[s.row, { justifyContent: 'space-between' }]}>
              <Line style={{ fontSize: 12, fontWeight: '600', color: FAM.lilac }}>{t('home.membership')}</Line>
              <Badge label={t('home.active')} tone="success" />
            </View>
            <Line style={{ fontSize: 17, fontWeight: '600', color: FAM.white }}>{main.styleId} • {pick(hallById(main.hallId).name)}</Line>
            <View style={{ flexDirection: 'row' }}>
              <View style={{ flex: 1 }}>
                <Line style={big}>{main.expiresAt ? daysUntil(main.expiresAt, now) : '—'}</Line>
                <Line style={[s.sub, { color: FAM.brand }]}>{t('home.daysLeft')}</Line>
              </View>
              <View style={{ flex: 1 }}>
                <Line style={big}>{main.lessonsLeft}</Line>
                <Line style={[s.sub, { color: FAM.brand }]}>{t('home.lessonsLeft', { total: main.lessonsTotal })}</Line>
              </View>
            </View>
            <ProgressBar value={main.lessonsLeft / main.lessonsTotal} color={FAM.lilac} track="#5B3468" />
            {main.expiresAt ? <Line style={[s.sub, { color: FAM.brand }]}>{t('home.validTill', { date: f.date(main.expiresAt) })}</Line> : null}
          </Card>
        ) : null}

        {others.map((m) => (
          <Card key={m.id} style={{ borderStartWidth: 4, borderStartColor: hallById(m.hallId).color }}>
            <Line style={s.section}>{m.styleId} • {pick(hallById(m.hallId).name)}</Line>
            <Line style={s.sub}>{m.expiresAt
              ? t('home.lessonsShort', { left: m.lessonsLeft, total: m.lessonsTotal, date: f.date(m.expiresAt) })
              : t('home.notStarted', { left: m.lessonsLeft, total: m.lessonsTotal, date: f.date(addDays(m.purchasedAt, DEFAULT_RULES.activationMaxDays)) })}</Line>
          </Card>
        ))}

        <Card>
          <Line style={s.section}>{t('home.bonus')}</Line>
          <Line style={s.sub}>{t('home.bonusProgress', { style: 'High Heels', streak: bonus.streak, goal: DEFAULT_RULES.bonusStreak })}</Line>
          <ProgressBar value={bonus.streak / DEFAULT_RULES.bonusStreak} />
        </Card>

        <Line style={s.section}>{t('home.myClasses')}</Line>
        {myClasses.map((c) => (
          <Pressable key={c.id} onPress={() => router.push({ pathname: '/student/class/[id]', params: { id: c.id } })}>
            <Card>
              <Line style={s.section}>{f.dayTime(c.startsAt)} • {c.styleId}</Line>
              <Line style={s.sub}>{pick(hallById(c.hallId).name)} • {teacherName(c.teacherId)}</Line>
              <Badge label={t('home.booked')} tone="success" />
              {freeCancelDeadline(c.startsAt) > now ? (
                <Line style={[s.sub, { color: FAM.success }]}>{t('home.freeCancelUntil', { date: f.dayTime(freeCancelDeadline(c.startsAt)) })}</Line>
              ) : null}
            </Card>
          </Pressable>
        ))}
      </ScrollView>
    </Screen>
  );
}
