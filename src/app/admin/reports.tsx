// A07 Отчёты — в дизайне ещё нет. Заглушка со списком будущих отчётов из анкеты (6.4).
import { Text } from 'react-native';

import { Card, Header, Screen, s } from '@/features/admin/ui';

const PLANNED = [
  'Выручка за месяц (по залам и по счетам Яна / Лара)',
  'Посещаемость каждого занятия',
  'Сколько занятий провёл каждый преподаватель (для оплаты)',
];

export default function AdminReports() {
  return (
    <Screen>
      <Header title="Отчёты" over="Скоро" />
      <Card style={{ marginHorizontal: 20 }}>
        {PLANNED.map((p) => <Text key={p} style={s.sub}>• {p}</Text>)}
      </Card>
    </Screen>
  );
}
