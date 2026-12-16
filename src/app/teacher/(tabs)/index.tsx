// T01 Сегодня: занятия преподавателя; нажать — отметить посещаемость
import { useState } from 'react';
import { ScrollView } from 'react-native';

import { Header, s, Screen } from '@/features/admin/ui';
import { CLASSES, DEMO_TEACHER, sameDay } from '@/features/classes/demo-data';
import { useFormat } from '@/features/classes/format';
import { Line } from '@/features/classes/line';
import { TeacherClassCard } from '@/features/teacher/class-card';
import { useI18n } from '@/i18n';

export default function TeacherToday() {
  const { t } = useI18n();
  const f = useFormat();
  const [now] = useState(() => new Date());
  const mine = CLASSES.filter((c) => c.teacherId === DEMO_TEACHER.id && c.status === 'scheduled' && sameDay(c.startsAt, now));

  return (
    <Screen>
      <Header title={t('tabs.today')} over={f.dayHeader(now)} />
      <ScrollView contentContainerStyle={s.content}>
        {mine.length === 0 ? <Line style={s.sub}>{t('teacher.empty')}</Line> : null}
        {mine.map((c) => <TeacherClassCard key={c.id} c={c} />)}
      </ScrollView>
    </Screen>
  );
}
