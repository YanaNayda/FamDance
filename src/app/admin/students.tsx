// A04 Ученицы: поиск по имени/телефону, фильтры, список.
import { useMemo, useState } from 'react';
import { FlatList, Text, TextInput, View } from 'react-native';

import { FAM } from '@/constants/fam';
import { STUDENTS, type StudentFilter } from '@/features/admin/mock-data';
import { Avatar, Badge, Chip, Header, Icon, RoundButton, Screen, s } from '@/features/admin/ui';

export default function AdminStudents() {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<StudentFilter>('all');

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return STUDENTS.filter((x) => {
      if (filter === 'expiring' && !x.expiring) return false;
      if (filter === 'none' && !x.noMembership) return false;
      if (!needle) return true;
      return x.name.toLowerCase().includes(needle) || x.phone.replace(/\D/g, '').includes(needle.replace(/\D/g, '') || '§');
    });
  }, [q, filter]);

  return (
    <Screen>
      <Header title="Ученицы" over={`всего ${STUDENTS.length} · активных ${STUDENTS.filter((x) => !x.noMembership).length}`} right={<RoundButton icon="plus" />} />
      <FlatList
        data={list}
        keyExtractor={(x) => x.id}
        contentContainerStyle={s.content}
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <View style={[s.row, { backgroundColor: FAM.surface, borderRadius: 12, borderWidth: 1, borderColor: FAM.line, paddingHorizontal: 14 }]}>
              <Icon name="search" color={FAM.muted} size={20} />
              <TextInput
                value={q}
                onChangeText={setQ}
                placeholder="Поиск по имени или телефону"
                placeholderTextColor={FAM.muted}
                style={{ flex: 1, fontSize: 15, paddingVertical: 12, color: FAM.text }}
              />
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Chip label="Все" active={filter === 'all'} onPress={() => setFilter('all')} />
              <Chip label="Истекают" active={filter === 'expiring'} onPress={() => setFilter('expiring')} />
              <Chip label="Без абонемента" active={filter === 'none'} onPress={() => setFilter('none')} />
            </View>
          </View>
        }
        ListEmptyComponent={<Text style={[s.sub, { textAlign: 'center', marginTop: 24 }]}>Никого не нашли</Text>}
        renderItem={({ item }) => (
          <View style={s.listItem}>
            <Avatar initials={item.initials} color={item.hall === 'BY' ? FAM.hallBY : FAM.lilac} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontSize: 15, fontWeight: '500', color: FAM.text }}>{item.name}</Text>
              <Text style={[s.sub, { fontSize: 12 }]}>{item.info}</Text>
            </View>
            {item.badge ? <Badge label={item.badge.label} tone={item.badge.tone} /> : null}
            <Icon name="chev" color={FAM.muted} />
          </View>
        )}
      />
    </Screen>
  );
}
