// Занятие в списке преподавателя; нажать — список учениц и отметка посещаемости
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Badge, Card, Icon, s } from '@/features/admin/ui';
import { hallById, type DemoClass } from '@/features/classes/demo-data';
import { useFormat } from '@/features/classes/format';
import { Line } from '@/features/classes/line';
import { useI18n } from '@/i18n';

import { useTeacher } from './store';

export function TeacherClassCard({ c }: { c: DemoClass }) {
  const { t, pick } = useI18n();
  const f = useFormat();
  const { marks } = useTeacher();
  return (
    <Pressable onPress={() => router.push({ pathname: '/teacher/attendance/[id]', params: { id: c.id } })}>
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
  );
}
