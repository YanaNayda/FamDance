import type { Attendance } from '@fam/rules';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Card, Screen, Text } from '../../../components/ui';
import { colors, space } from '../../../theme/tokens';

const DEMO_STUDENTS = [
  { id: 'a', name: 'Maya K.', lessonsLeft: 3 },
  { id: 'b', name: 'Olga S.', lessonsLeft: 6 },
  { id: 'c', name: 'Dana L.', lessonsLeft: 1 },
];

/** Figma T02 Mark attendance. Unmarked = counted as used (spec §2). */
export default function MarkAttendance() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [marks, setMarks] = useState<Record<string, Attendance>>({});

  return (
    <Screen title={t('teacher.markAttendance')}>
      <Text variant="caption" color={colors.muted}>Session {id}</Text>
      {DEMO_STUDENTS.map((s) => (
        <Card key={s.id}>
          <Text variant="headline">{s.name}</Text>
          <Text variant="caption" color={colors.muted}>{s.lessonsLeft} left</Text>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            {(['attended', 'no_show'] as const).map((a) => (
              <View key={a} style={{ flex: 1 }}>
                <Button
                  kind={marks[s.id] === a ? 'primary' : 'ghost'}
                  title={a === 'attended' ? t('teacher.attended') : t('teacher.noShow')}
                  onPress={() => setMarks((m) => ({ ...m, [s.id]: a }))}
                />
              </View>
            ))}
          </View>
        </Card>
      ))}
      {/* TODO(phase 1): mark_attendance RPC */}
      <Button title={t('common.save')} />
    </Screen>
  );
}
