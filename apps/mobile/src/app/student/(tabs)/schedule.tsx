import { bookingClosesAt, hoursBetween } from '@fam/rules';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Card, Chip, Screen, Text } from '../../../components/ui';
import { halls, myBookings, nameOf, sessions, styles, teachers } from '../../../data/mock';
import { fmtDayHeader, fmtTime } from '../../../lib/format';
import { colors, hallColor, radius, space } from '../../../theme/tokens';

/** Figma S06 Schedule: hall filter + list grouped by day. TODO: day strip (as in Figma), month ahead, style filter. */
export default function Schedule() {
  const { t } = useTranslation();
  const [hall, setHall] = useState<string | null>(null);
  const now = new Date();
  const list = sessions.filter((s) => !hall || s.hallId === hall).sort((a, b) => +a.startsAt - +b.startsAt);

  const filters = [{ id: null, name: t('schedule.allHalls') }, ...halls];

  return (
    <Screen title={t('schedule.title')}>
      <View style={{ flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.md, padding: 4, marginBottom: space.lg }}>
        {filters.map((f) => {
          const active = hall === f.id;
          return (
            <Pressable key={f.id ?? 'all'} onPress={() => setHall(f.id)} style={{ flex: 1, alignItems: 'center', paddingVertical: space.sm, borderRadius: radius.sm, backgroundColor: active ? colors.primary : 'transparent' }}>
              <Text variant="headline" color={active ? colors.surface : colors.text} style={{ fontSize: 14 }}>{f.name}</Text>
            </Pressable>
          );
        })}
      </View>

      {list.map((s, i) => {
        const newDay = i === 0 || list[i - 1].startsAt.toDateString() !== s.startsAt.toDateString();
        const cancelled = s.status === 'cancelled';
        const booked = myBookings.some((b) => b.sessionId === s.id);
        const left = s.capacity - s.bookedCount;
        const closesInH = hoursBetween(now, bookingClosesAt(s.startsAt));
        return (
          <View key={s.id}>
          {newDay && <Text variant="overline" color={colors.muted} style={{ marginVertical: space.sm }}>{fmtDayHeader(s.startsAt).toUpperCase()}</Text>}
          <Pressable onPress={() => router.push(`/student/class/${s.id}`)}>
            <Card style={{ flexDirection: 'row', gap: space.md, opacity: cancelled ? 0.6 : 1 }}>
              <View style={{ width: 52 }}>
                <Text variant="headline">{fmtTime(s.startsAt)}</Text>
                <Text variant="caption" color={colors.muted}>{s.durationMin} {t('common.min')}</Text>
              </View>
              <View style={{ width: 3, borderRadius: 2, backgroundColor: hallColor(s.hallId) }} />
              <View style={{ flex: 1 }}>
                <Text variant="headline">{nameOf(styles, s.styleId)} • {nameOf(halls, s.hallId)}</Text>
                <Text variant="caption" color={colors.muted}>{nameOf(teachers, s.teacherId)}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {cancelled && <Chip label={t('schedule.cancelled')} tone="danger" />}
                  {booked && <Chip label={t('home.booked')} tone="success" />}
                  {!cancelled && !booked && <Chip label={t('schedule.spotsLeft', { count: left })} />}
                  {!cancelled && closesInH > 0 && closesInH < 3 && (
                    <Chip label={t('schedule.closesIn', { time: `${Math.floor(closesInH)}:${String(Math.round((closesInH % 1) * 60)).padStart(2, '0')}` })} tone="warning" />
                  )}
                </View>
              </View>
            </Card>
          </Pressable>
          </View>
        );
      })}
    </Screen>
  );
}
