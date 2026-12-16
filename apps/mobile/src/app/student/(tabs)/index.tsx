import { computeBonus, DEFAULT_RULES, freeCancelDeadline } from '@fam/rules';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Card, Chip, ProgressBar, Screen, Text } from '../../../components/ui';
import { heelsHistory, halls, myBookings, mySubscriptions, nameOf, sessions, styles, teachers } from '../../../data/mock';
import { useAuth } from '../../../lib/auth';
import { daysUntil, fmtDate, fmtDayTime, fmtTime } from '../../../lib/format';
import { colors, hallColor, space } from '../../../theme/tokens';

/** Figma S05 Home: membership transparency (days + lessons left), bonus, my classes. */
export default function Home() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const [main, ...others] = mySubscriptions; // TODO: load from get_my_status
  const bonus = computeBonus(heelsHistory);

  return (
    <Screen>
      <Text variant="title" style={{ marginBottom: space.lg }}>{t('home.hi', { name: profile?.fullName })} 👋</Text>

      {main && (
        <Card dark>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text variant="overline" color={colors.lilac}>{t('home.membership').toUpperCase()}</Text>
            <Chip label={t('home.active')} tone="success" />
          </View>
          <Text variant="headline" color={colors.surface}>
            {nameOf(styles, main.styleId)} • {nameOf(halls, main.hallId)}
          </Text>
          <View style={{ flexDirection: 'row', marginTop: space.lg }}>
            <View style={{ flex: 1 }}>
              <Text variant="display" color={colors.surface}>{main.expiresAt ? daysUntil(main.expiresAt) : '—'}</Text>
              <Text variant="caption" color={colors.brand}>{t('home.daysLeft')}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="display" color={colors.surface}>{main.lessonsLeft}</Text>
              <Text variant="caption" color={colors.brand}>{t('home.lessonsLeft', { total: main.lessonsTotal })}</Text>
            </View>
          </View>
          <ProgressBar value={main.lessonsLeft / main.lessonsTotal} color={colors.lilac} track={colors.primary2} />
          {main.expiresAt && (
            <Text variant="caption" color={colors.brand} style={{ marginTop: space.sm }}>
              {t('home.validTill', { date: fmtDate(main.expiresAt) })}
            </Text>
          )}
        </Card>
      )}

      {others.map((s) => (
        <Card key={s.id} style={{ borderStartWidth: 4, borderStartColor: hallColor(s.hallId) }}>
          <Text variant="headline">{nameOf(styles, s.styleId)} • {nameOf(halls, s.hallId)}</Text>
          <Text variant="caption" color={colors.muted}>
            {t('home.lessonsShort', { left: s.lessonsLeft, total: s.lessonsTotal, date: s.expiresAt ? fmtDate(s.expiresAt) : '—' })}
          </Text>
        </Card>
      ))}

      <Card>
        <Text variant="headline">{t('home.bonus')}</Text>
        <Text variant="caption" color={colors.muted}>
          {t('home.bonusProgress', { style: 'High Heels', streak: bonus.streak, goal: DEFAULT_RULES.bonusStreak })}
        </Text>
        <ProgressBar value={bonus.streak / DEFAULT_RULES.bonusStreak} />
      </Card>

      <Text variant="headline" style={{ marginVertical: space.sm }}>{t('home.myClasses')}</Text>
      {myBookings.map(({ sessionId }) => {
        const s = sessions.find((x) => x.id === sessionId)!;
        return (
          <Pressable key={sessionId} onPress={() => router.push(`/student/class/${s.id}`)}>
            <Card>
              <Text variant="headline">{fmtTime(s.startsAt)} • {nameOf(styles, s.styleId)}</Text>
              <Text variant="caption" color={colors.muted}>{nameOf(halls, s.hallId)} • {nameOf(teachers, s.teacherId)}</Text>
              <Chip label={t('home.booked')} tone="success" />
              <Text variant="caption" color={colors.success}>
                {t('home.freeCancelUntil', { date: fmtDayTime(freeCancelDeadline(s.startsAt)) })}
              </Text>
            </Card>
          </Pressable>
        );
      })}
    </Screen>
  );
}
