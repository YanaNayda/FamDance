// S06 Расписание ученицы: календарь на месяц, фильтр по залу; нажать на день — его занятия
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { HALLS } from '@/features/admin/mock-data';
import { Badge, Card, Header, s, Screen, Segmented } from '@/features/admin/ui';
import { CLASSES, hallById, sameDay, teacherName } from '@/features/classes/demo-data';
import { useFormat } from '@/features/classes/format';
import { Line } from '@/features/classes/line';
import { MonthCalendar } from '@/features/classes/month-calendar';
import { bookingClosesAt, hoursBetween } from '@/features/classes/rules';
import { useStudent } from '@/features/student/store';
import { useI18n } from '@/i18n';

export default function StudentSchedule() {
  const { t, pick } = useI18n();
  const f = useFormat();
  const { bookings } = useStudent();
  const [hall, setHall] = useState('all');
  const [now] = useState(() => new Date());
  const [day, setDay] = useState(now);
  const inHall = CLASSES.filter((c) => hall === 'all' || c.hallId === hall);
  const list = inHall.filter((c) => sameDay(c.startsAt, day));

  return (
    <Screen>
      <Header title={t('tabs.schedule')} />
      <ScrollView contentContainerStyle={s.content}>
        <Segmented
          value={hall}
          onChange={setHall}
          options={[{ key: 'all', label: t('classes.allHalls') }, ...HALLS.map((h) => ({ key: h.id, label: pick(h.name) }))]}
        />
        <MonthCalendar classes={inHall} selected={day} onSelect={setDay} bookedIds={bookings} />
        <Line style={s.section}>{f.dayHeader(day)}</Line>
        {list.length === 0 ? <Line style={s.sub}>{t('calendar.empty')}</Line> : null}
        {list.map((c) => {
          const past = c.startsAt < now;
          const cancelled = c.status === 'cancelled';
          const booked = bookings.includes(c.id);
          const minutes = Math.floor(hoursBetween(now, bookingClosesAt(c.startsAt)) * 60);
          return (
            <Pressable key={c.id} disabled={past} onPress={() => router.push({ pathname: '/student/class/[id]', params: { id: c.id } })}>
                <Card style={{ flexDirection: 'row', gap: 12, opacity: cancelled || past ? 0.6 : 1 }}>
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
                      {booked ? <Badge label={t(past ? 'teacher.attended' : 'home.booked')} tone="success" /> : null}
                      {!cancelled && !booked && !past ? <Badge label={t('classes.spotsLeft', { n: c.capacity - c.bookedCount })} tone="muted" /> : null}
                      {!cancelled && !booked && minutes > 0 && minutes < 180 ? (
                        <Badge label={t('classes.closesIn', { time: `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}` })} tone="warning" />
                      ) : null}
                    </View>
                  </View>
                </Card>
            </Pressable>
          );
        })}
      </ScrollView>
    </Screen>
  );
}
