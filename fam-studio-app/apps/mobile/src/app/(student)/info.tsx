import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';
import { Brand, Card, Muted, Screen, Subtitle } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

export default function Info() {
  const { t } = useTranslation();
  const [halls, setHalls] = useState<{ id: string; name: string; address: string }[]>([]);
  const [teachers, setTeachers] = useState<{ id: string; first_name: string; last_name: string; role: string }[]>([]);

  useFocusEffect(
    useCallback(() => {
      supabase.from('halls').select('id, name, address').order('name').then(({ data }) => setHalls(data ?? []));
      supabase.from('teachers_v').select('*').eq('role', 'teacher').order('first_name').then(({ data }) => setTeachers(data ?? []));
    }, []),
  );

  const rules = t('info.rulesList', { returnObjects: true }) as string[];

  return (
    <Screen>
      <Brand />
      <Subtitle>{t('info.halls')}</Subtitle>
      {halls.map((h) => (
        <Card key={h.id}>
          <Text style={{ fontWeight: '700', color: colors.primary }}>{h.name}</Text>
          <Muted>{h.address}</Muted>
        </Card>
      ))}
      <Subtitle>{t('info.teachers')}</Subtitle>
      <Card>
        {teachers.map((p) => (
          <Text key={p.id} style={{ color: colors.text }}>{[p.first_name, p.last_name].filter(Boolean).join(' ')}</Text>
        ))}
      </Card>
      <Subtitle>{t('info.rules')}</Subtitle>
      <Card>
        {rules.map((r) => (
          <Text key={r} style={{ color: colors.text, lineHeight: 22 }}>• {r}</Text>
        ))}
      </Card>
    </Screen>
  );
}
