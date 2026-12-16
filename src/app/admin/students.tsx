// A04 Ученицы: поиск по имени/телефону, фильтры. Из «Обзора» можно прийти сразу с фильтром «Истекают».
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';

import { FAM } from '@/constants/fam';
import { NotificationsButton } from '@/features/admin/notifications';
import { hasNoMembership, isExpiring } from '@/features/admin/mock-data';
import { useAdmin } from '@/features/admin/store';
import { StudentCard, studentSummary } from '@/features/admin/student-card';
import { Avatar, Badge, Chip, Header, Icon, Screen, s } from '@/features/admin/ui';
import { useI18n } from '@/i18n';

type Filter = 'all' | 'expiring' | 'none';

export default function AdminStudents() {
  const { t, pick } = useI18n();
  const { students, remind, hallColor } = useAdmin();
  const [openId, setOpenId] = useState<string | null>(null);
  const params = useLocalSearchParams<{ filter?: Filter }>();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>(params.filter ?? 'all');
  const [reminded, setReminded] = useState<Record<string, boolean>>({});

  // Пришли из «Обзора» с новым фильтром — переключаем (без useEffect, прямо при отрисовке)
  const [lastParam, setLastParam] = useState(params.filter);
  if (params.filter !== lastParam) {
    setLastParam(params.filter);
    if (params.filter) setFilter(params.filter);
  }

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const digits = needle.replace(/\D/g, '');
    return students.filter((x) => {
      if (filter === 'expiring' && !isExpiring(x)) return false;
      if (filter === 'none' && !hasNoMembership(x)) return false;
      if (!needle) return true;
      const names = Object.values(x.name).join(' ').toLowerCase();
      return names.includes(needle) || (digits.length > 0 && x.phone.replace(/\D/g, '').includes(digits));
    });
  }, [q, filter, students]);

  return (
    <Screen>
      <Header
        title={t('tabs.students')}
        over={t('students.summary', { total: students.length, active: students.filter((x) => !hasNoMembership(x)).length })}
        right={<NotificationsButton />}
      />
      <FlatList
        data={list}
        keyExtractor={(x) => x.id}
        contentContainerStyle={s.content}
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <View style={[s.row, { backgroundColor: FAM.surface, borderRadius: 12, borderWidth: 1, borderColor: FAM.line, paddingHorizontal: 14 }]}>
              <Icon name="search" color={FAM.muted} />
              <TextInput
                value={q}
                onChangeText={setQ}
                placeholder={t('students.search')}
                placeholderTextColor={FAM.muted}
                style={{ flex: 1, fontSize: 15, paddingVertical: 12, color: FAM.text }}
              />
            </View>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <Chip label={t('common.all')} active={filter === 'all'} onPress={() => setFilter('all')} />
              <Chip label={t('students.expiring')} active={filter === 'expiring'} onPress={() => setFilter('expiring')} />
              <Chip label={t('students.none')} active={filter === 'none'} onPress={() => setFilter('none')} />
            </View>
          </View>
        }
        ListEmptyComponent={<Text style={[s.sub, { textAlign: 'center', marginTop: 24 }]}>{t('students.empty')}</Text>}
        renderItem={({ item }) => {
          const sum = studentSummary(item, t);
          return (
          <Pressable onPress={() => setOpenId(item.id)} style={({ pressed }) => [s.listItem, pressed && { opacity: 0.7 }]}>
            <Avatar initials={item.initials} color={hallColor(item.hall)} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontSize: 15, fontWeight: '500', color: FAM.text }}>{pick(item.name)}</Text>
              <Text style={[s.sub, { fontSize: 12 }]}>{sum.info}</Text>
            </View>
            {isExpiring(item) && !item.freezeRequest ? (
              reminded[item.id] ? (
                <Badge label={t('common.done')} tone="success" />
              ) : (
                <Pressable
                  onPress={() => { remind(pick(item.name)); setReminded((r) => ({ ...r, [item.id]: true })); }}
                  style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: FAM.primary }}>
                  <Text style={{ color: FAM.white, fontSize: 12, fontWeight: '600' }}>{t('expiring.remind')}</Text>
                </Pressable>
              )
            ) : sum.badge ? (
              <Badge label={sum.badge.label} tone={sum.badge.tone} />
            ) : null}
            <Icon name="chev" color={FAM.muted} size={18} />
          </Pressable>
          );
        }}
      />
      {openId ? <StudentCard studentId={openId} onClose={() => setOpenId(null)} /> : null}
    </Screen>
  );
}
