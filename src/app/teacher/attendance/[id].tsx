// T02 Отметка посещаемости. Неотмеченная запись всё равно списывается (правило студии).
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { activeMembership, STUDENTS } from '@/features/admin/mock-data';
import { Button, Card, Header, s, Screen } from '@/features/admin/ui';
import { CLASSES } from '@/features/classes/demo-data';
import { useFormat } from '@/features/classes/format';
import { useTeacher, type Marks } from '@/features/teacher/store';
import { useI18n } from '@/i18n';

export default function MarkAttendance() {
  const { t, pick } = useI18n();
  const f = useFormat();
  const { id } = useLocalSearchParams<{ id: string }>();
  const saved = useTeacher();
  const [marks, setMarks] = useState<Marks>(saved.marks[id] ?? {});
  const c = CLASSES.find((x) => x.id === id);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/teacher' as Href));
  if (!c) return <Screen><Header title="404" /></Screen>;

  return (
    <Screen>
      <Header title={t('mark.title')} over={`${f.time(c.startsAt)} • ${c.styleId}`} />
      <ScrollView contentContainerStyle={s.content}>
        {STUDENTS.slice(0, c.bookedCount).map((st) => {
          const m = activeMembership(st);
          return (
            <Card key={st.id}>
              <Text style={s.section}>{pick(st.name)}</Text>
              <Text style={s.sub}>{m ? t('student.left', { n: m.lessonsLeft }) : t('card.none')}</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {(['attended', 'no_show'] as const).map((a) => (
                  <View key={a} style={{ flex: 1 }}>
                    <Button
                      kind={marks[st.id] === a ? 'primary' : 'secondary'}
                      label={t(a === 'attended' ? 'teacher.attended' : 'teacher.noShow')}
                      onPress={() => setMarks((prev) => ({ ...prev, [st.id]: a }))}
                    />
                  </View>
                ))}
              </View>
            </Card>
          );
        })}
        <Button label={t('mark.save')} onPress={() => { saved.saveMarks(id, marks); close(); }} />
        <Button kind="secondary" label={t('common.cancel')} onPress={close} />
      </ScrollView>
    </Screen>
  );
}
