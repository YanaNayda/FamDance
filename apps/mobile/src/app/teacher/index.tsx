import { router } from 'expo-router';
import { Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Card, Screen, Text } from '../../components/ui';
import { halls, nameOf, sessions, styles } from '../../data/mock';
import { fmtTime } from '../../lib/format';
import { colors } from '../../theme/tokens';

/** Figma T01 Today: the teacher's classes; tap one to mark attendance. */
export default function TeacherToday() {
  const { t } = useTranslation();
  const mine = sessions.filter((s) => s.teacherId === 't1' && s.status === 'scheduled'); // TODO: current teacher
  return (
    <Screen title={t('teacher.today')}>
      {mine.map((s) => (
        <Pressable key={s.id} onPress={() => router.push(`/teacher/attendance/${s.id}`)}>
          <Card>
            <Text variant="headline">{fmtTime(s.startsAt)} • {nameOf(styles, s.styleId)}</Text>
            <Text variant="caption" color={colors.muted}>{nameOf(halls, s.hallId)} · {s.bookedCount}/{s.capacity}</Text>
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}
