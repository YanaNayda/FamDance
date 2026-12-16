// S06 Расписание ученицы: фильтр по залу, список по дням
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { HALLS } from '@/features/admin/mock-data';
import { Badge, Card, Header, s, Screen, Segmented } from '@/features/admin/ui';
import { CLASSES, hallById, teacherName } from '@/features/classes/demo-data';
import { useFormat } from '@/features/classes/format';
import { Line } from '@/features/classes/line';
import { bookingClosesAt, hoursBetween } from '@/features/classes/rules';
import { useStudent } from '@/features/student/store';
import { useI18n } from '@/i18n';

export default function StudentSchedule() {
  const { t, pick } = useI18n();
  const f = useFormat();
  const { bookings } = useStudent();
  const [hall, setHall] = useState('all');
  const [now] = useState(() => new Date());
  const list = CLASSES.filter((c) => hall === 'all' || c.hallId === hall).sort((a, b) => +a.startsAt - +b.startsAt);

  return (
    <Screen>
      <Header title={t('tabs.schedule')} />
      <ScrollView contentContainerStyle={s.content}>
        <Segmented
          value={hall}
          onChange={setHall}
          options={[{ key: 'all', label: t('classes.allHalls') }, ...HALLS.map((h) => ({ key: h.id, label: pick(h.name) }))]}
        />
        {list.map((c, i) => {
          const newDay = i === 0 || list[i - 1].startsAt.toDateString() !== c.startsAt.toDateString();
          const cancelled = c.status === 'cancelled';
          const booked = bookings.includes(c.id);
          const minutes = Math.floor(hoursBetween(now, bookingClosesAt(c.startsAt)) * 60);
          return (
            <View key={c.id} style={{ gap: 8 }}>
              {newDay ? <Line style={s.section}>{f.dayHeader(c.startsAt)}</Line> : null}
              <Pressable onPress={() => router.push({ pathname: '/student/class/[id]', params: { id: c.id } })}>
                <Card style={{ flexDirection: 'row', gap: 12, opacity: cancelled ? 0.6 : 1 }}>
                  <View style={{ width: 52 }}>
                    <Line style={[s.section, { marginTop: 0 }]}>{f.time(c.startsAt)}</Line>
                    <Line style={s.sub}>{c.durationMin} {t('common.min')}</Line>
                  </View>
                  <View style={{ width: 3, borderRadius: 2, backgroundColor: hallById(c.hallId).color }} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Line style={[s.section, { marginTop: 0 }]}>{c.styleId} • {pick(hallById(c.hallId).name)}</Line>
                    <Line style={s.sub}>{teacherName(c.teacherId)}</Line>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                      {cancelled ? <Badge label={t('classes.cancelled')} tone="danger" /> : null}
                      {booked ? <Badge label={t('home.booked')} tone="success" /> : null}
                      {!cancelled && !booked ? <Badge label={t('classes.spotsLeft', { n: c.capacity - c.bookedCount })} tone="muted" /> : null}
                      {!cancelled && !booked && minutes > 0 && minutes < 180 ? (
                        <Badge label={t('classes.closesIn', { time: `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}` })} tone="warning" />
                      ) : null}
                    </View>
                  </View>
                </Card>
              </Pressable>
            </View>
          );
        })}
      </ScrollView>
    </Screen>
  );
}
