// T03–T04 Мой месяц: календарь занятий преподавателя, нажать на день — его занятия.
// TODO: замена и быстрое добавление ученицы.
import { useState } from 'react';
import { ScrollView } from 'react-native';

import { Header, s, Screen } from '@/features/admin/ui';
import { CLASSES, DEMO_TEACHER, sameDay } from '@/features/classes/demo-data';
import { useFormat } from '@/features/classes/format';
import { Line } from '@/features/classes/line';
import { MonthCalendar } from '@/features/classes/month-calendar';
import { TeacherClassCard } from '@/features/teacher/class-card';
import { useI18n } from '@/i18n';

const MINE = CLASSES.filter((c) => c.teacherId === DEMO_TEACHER.id && c.status === 'scheduled');

export default function TeacherMonth() {
  const { t } = useI18n();
  const f = useFormat();
  const [day, setDay] = useState(() => new Date());
  const list = MINE.filter((c) => sameDay(c.startsAt, day));

  return (
    <Screen>
      <Header title={t('tabs.month')} />
      <ScrollView contentContainerStyle={s.content}>
        <MonthCalendar classes={MINE} selected={day} onSelect={setDay} />
        <Line style={s.section}>{f.dayHeader(day)}</Line>
        {list.length === 0 ? <Line style={s.sub}>{t('calendar.empty')}</Line> : null}
        {list.map((c) => <TeacherClassCard key={c.id} c={c} />)}
      </ScrollView>
    </Screen>
  );
}
