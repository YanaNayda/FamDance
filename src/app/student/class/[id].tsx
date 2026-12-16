// S07 Карточка занятия и запись. Правила проверяем для удобства; окончательно — на сервере.
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';

import { FAM } from '@/constants/fam';
import { DEFAULT_RULES } from '@/constants/studio-rules';
import { Button, Card, Header, s, Screen } from '@/features/admin/ui';
import { CLASSES, hallById, teacherName } from '@/features/classes/demo-data';
import { useFormat } from '@/features/classes/format';
import { Line } from '@/features/classes/line';
import { canBook, freeCancelDeadline } from '@/features/classes/rules';
import { useStudent } from '@/features/student/store';
import { useI18n } from '@/i18n';

export default function ClassDetails() {
  const { t, pick } = useI18n();
  const f = useFormat();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { bookings, subscriptions, book } = useStudent();
  const [now] = useState(() => new Date());
  const c = CLASSES.find((x) => x.id === id);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/student' as Href));
  if (!c) return <Screen><Header title="404" /></Screen>;

  const booked = bookings.includes(c.id);
  const check = canBook(c, subscriptions, now);
  const deadline = freeCancelDeadline(c.startsAt);

  return (
    <Screen>
      <Header title={c.styleId} />
      <ScrollView contentContainerStyle={s.content}>
        <Card>
          <Line style={s.section}>{f.date(c.startsAt)} · {f.time(c.startsAt)}</Line>
          <Line style={s.sub}>{pick(hallById(c.hallId).name)} • {teacherName(c.teacherId)}</Line>
          {c.status === 'scheduled' && deadline > now ? <Line style={s.sub}>{t('home.freeCancelUntil', { date: f.dayTime(deadline) })}</Line> : null}
        </Card>
        {booked ? (
          <Line style={[s.section, { color: FAM.success }]}>{t('booking.ok')}</Line>
        ) : (
          <>
            {!check.ok ? <Line style={{ color: FAM.danger }}>{t(`booking.${check.reason}`, { n: DEFAULT_RULES.bookingClosesHours })}</Line> : null}
            <Button label={t('classes.book')} disabled={!check.ok} onPress={() => book(c.id)} />
          </>
        )}
        <Button kind="secondary" label={t('common.close')} onPress={close} />
      </ScrollView>
    </Screen>
  );
}
