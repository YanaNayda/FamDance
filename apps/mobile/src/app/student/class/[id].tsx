import { canBook, freeCancelDeadline } from '@fam/rules';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Card, Screen, Text } from '../../../components/ui';
import { halls, mySubscriptions, nameOf, sessions, styles, teachers } from '../../../data/mock';
import { fmtDate, fmtDayTime, fmtTime } from '../../../lib/format';
import { colors, space } from '../../../theme/tokens';

/** Figma S07 Class details + book. Rules are checked client-side for UX; the server re-checks (book_session). */
export default function ClassDetails() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = sessions.find((x) => x.id === id);
  if (!s) return <Screen title="404" />;

  const check = canBook(s, mySubscriptions, new Date());

  return (
    <Screen title={nameOf(styles, s.styleId)}>
      <Card>
        <Text variant="headline">{fmtDate(s.startsAt)} · {fmtTime(s.startsAt)}</Text>
        <Text color={colors.muted}>{nameOf(halls, s.hallId)} • {nameOf(teachers, s.teacherId)}</Text>
        <Text variant="caption" color={colors.muted} style={{ marginTop: space.sm }}>
          {t('home.freeCancelUntil', { date: fmtDayTime(freeCancelDeadline(s.startsAt)) })}
        </Text>
      </Card>
      {!check.ok && <Text color={colors.danger}>{t(`booking.${check.reason}`)}</Text>}
      <Button
        title={t('schedule.book')}
        disabled={!check.ok}
        onPress={() => {
          // TODO(phase 1): call the book_session RPC.
          Alert.alert(t('booking.ok'));
          router.back();
        }}
      />
      <Button kind="ghost" title={t('common.cancel')} onPress={() => router.back()} />
    </Screen>
  );
}
