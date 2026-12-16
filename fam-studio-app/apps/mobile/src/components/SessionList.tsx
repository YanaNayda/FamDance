import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import { Card, Muted, Subtitle } from './ui';
import { fmt } from '@/i18n';
import { groupByDate, type ScheduleItem } from '@/lib/schedule';
import { colors } from '@/lib/theme';

/** Sessions grouped by day; each opens the roster. `extra` renders admin actions under a session. */
export function SessionList({ items, extra }: { items: ScheduleItem[]; extra?: (s: ScheduleItem) => React.ReactNode }) {
  const { t } = useTranslation();
  return (
    <>
      {groupByDate(items).map(([date, sessions]) => (
        <View key={date} style={{ gap: 8 }}>
          <Subtitle>{fmt.dayHeader(sessions[0].starts_at)}</Subtitle>
          {sessions.map((s) => (
            <Card key={s.id}>
              <Link href={{ pathname: '/session/[id]', params: { id: s.id } }} asChild>
                <Pressable accessibilityRole="link" testID={`roster-link-${s.style_name}-${s.session_date}`}>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: s.status === 'cancelled' ? colors.muted : colors.primary }}>
                    {fmt.time(s.starts_at)} · {s.style_name} · {s.hall_name}
                  </Text>
                  <Muted>
                    {s.status === 'cancelled'
                      ? t('schedule.cancelled')
                      : `${t('teacher.roster')}: ${s.booked_count}/${s.capacity}` +
                        (s.substitute_teacher_id ? ` · ${t('teacher.substituteFor')}: ${s.substitute_name}` : ` · ${s.teacher_name}`)}
                  </Muted>
                </Pressable>
              </Link>
              {extra?.(s)}
            </Card>
          ))}
        </View>
      ))}
    </>
  );
}
