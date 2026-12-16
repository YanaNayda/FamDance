// T01 Сегодня: занятия преподавателя; нажать — отметить посещаемость
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Badge, Card, Header, Icon, s, Screen } from '@/features/admin/ui';
import { CLASSES, DEMO_TEACHER, hallById } from '@/features/classes/demo-data';
import { useFormat } from '@/features/classes/format';
import { Line } from '@/features/classes/line';
import { useTeacher } from '@/features/teacher/store';
import { useI18n } from '@/i18n';

export default function TeacherToday() {
  const { t, pick } = useI18n();
  const f = useFormat();
  const { marks } = useTeacher();
  const [now] = useState(() => new Date());
  const mine = CLASSES.filter(
    (c) => c.teacherId === DEMO_TEACHER.id && c.status === 'scheduled' && c.startsAt.toDateString() === now.toDateString(),
  );

  return (
    <Screen>
      <Header title={t('tabs.today')} over={f.dayHeader(now)} />
      <ScrollView contentContainerStyle={s.content}>
        {mine.length === 0 ? <Line style={s.sub}>{t('teacher.empty')}</Line> : null}
        {mine.map((c) => (
          <Pressable key={c.id} onPress={() => router.push({ pathname: '/teacher/attendance/[id]', params: { id: c.id } })}>
            <Card style={{ borderStartWidth: 4, borderStartColor: hallById(c.hallId).color }}>
              <View style={s.row}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Line style={s.section}>{f.time(c.startsAt)} • {c.styleId}</Line>
                  <Line style={s.sub}>{pick(hallById(c.hallId).name)} · {c.bookedCount}/{c.capacity}</Line>
                  {marks[c.id] ? <Badge label={t('settings.saved')} tone="success" /> : null}
                </View>
                <Icon name="chev" />
              </View>
            </Card>
          </Pressable>
        ))}
      </ScrollView>
    </Screen>
  );
}
