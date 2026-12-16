// A07 Отчёты: статистика посещаемости — общий процент, тренд по неделям,
// по занятиям и сколько занятий провёл каждый преподаватель (для оплаты).
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { FAM } from '@/constants/fam';
import { ATTENDANCE, ATTENDANCE_TREND, type Period } from '@/features/admin/mock-data';
import { NotificationsButton } from '@/features/admin/notifications';
import { useAdmin } from '@/features/admin/store';
import { Card, Header, Screen, Segmented, s } from '@/features/admin/ui';
import { useI18n } from '@/i18n';

const rateColor = (r: number) => (r >= 85 ? FAM.success : r >= 70 ? FAM.primary : FAM.warning);

export default function AdminReports() {
  const { t, pick } = useI18n();
  const { teacherName, hallName, halls, businesses, revenueByHall } = useAdmin();
  const maxRevenue = Math.max(1, ...halls.map((h) => revenueByHall[h.id] ?? 0));
  const [period, setPeriod] = useState<Period>('week');
  const d = ATTENDANCE[period];
  const maxLessons = Math.max(...d.byTeacher.map((x) => x.lessons));

  return (
    <Screen>
      <Header title={t('reports.title')} over={t('tabs.reports')} right={<NotificationsButton />} />
      <ScrollView contentContainerStyle={s.content}>
        <Segmented value={period} onChange={setPeriod} options={[{ key: 'week', label: t('reports.week') }, { key: 'month', label: t('reports.month') }]} />

        {/* Выручка по залам за месяц — у каждого зала свой бизнес */}
        <Text style={s.section}>{t('reports.revenue')}</Text>
        <Card>
          {halls.map((h) => {
            const v = revenueByHall[h.id] ?? 0;
            return (
              <View key={h.id} style={{ gap: 6 }}>
                <View style={[s.row, { justifyContent: 'space-between' }]}>
                  <Text style={{ flex: 1, fontSize: 13, color: FAM.text }}>
                    {pick(h.name)} · {businesses.find((b) => b.id === h.business)?.name ?? '—'}
                  </Text>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: FAM.text }}>₪{v.toLocaleString('en-US')}</Text>
                </View>
                <Bar value={v} max={maxRevenue} color={h.color} />
              </View>
            );
          })}
        </Card>

        {/* Итоги */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Kpi value={`${d.rate}%`} label={t('reports.rate')} color={rateColor(d.rate)} />
          <Kpi value={String(d.visits)} label={t('reports.visits')} />
          <Kpi value={String(d.noShows)} label={t('reports.noShows')} color={FAM.danger} />
        </View>

        {/* Тренд за 4 недели — столбики */}
        <Text style={s.section}>{t('reports.trend')}</Text>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 14, height: 130, paddingTop: 8 }}>
            {ATTENDANCE_TREND.map((r, i) => (
              <View key={i} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: FAM.text }}>{r}%</Text>
                <View style={{ width: '70%', height: r, borderRadius: 8, backgroundColor: i === ATTENDANCE_TREND.length - 1 ? FAM.primary : FAM.lilac }} />
                <Text style={[s.sub, { fontSize: 11 }]}>{t('reports.weekN', { n: i + 1 })}</Text>
              </View>
            ))}
          </View>
        </Card>

        {/* По занятиям */}
        <Text style={s.section}>{t('reports.byClass')}</Text>
        <Card>
          {d.byClass.map((c) => (
            <View key={`${c.style}${c.hall}${c.time}`} style={{ gap: 6 }}>
              <View style={[s.row, { justifyContent: 'space-between' }]}>
                <Text style={{ flex: 1, fontSize: 13, color: FAM.text }}>{c.style} · {pick(hallName(c.hall))} · {c.time}</Text>
                <Text style={{ fontSize: 13, fontWeight: '700', color: rateColor(c.rate) }}>{c.rate}%</Text>
              </View>
              <Bar value={c.rate} max={100} color={rateColor(c.rate)} />
            </View>
          ))}
        </Card>

        {/* По преподавателям */}
        <Text style={s.section}>{t('reports.byTeacher')}</Text>
        <Card>
          {d.byTeacher.map((x) => (
            <View key={x.teacher} style={{ gap: 6 }}>
              <View style={[s.row, { justifyContent: 'space-between' }]}>
                <Text style={{ flex: 1, fontSize: 13, color: FAM.text }}>{teacherName(x.teacher)}</Text>
                <Text style={{ fontSize: 13, fontWeight: '700', color: FAM.text }}>{t('reports.lessons', { n: x.lessons })}</Text>
              </View>
              <Bar value={x.lessons} max={maxLessons} color={FAM.primary} />
            </View>
          ))}
        </Card>
      </ScrollView>
    </Screen>
  );
}

function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: FAM.bg, overflow: 'hidden' }}>
      <View style={{ width: `${Math.round((value / max) * 100)}%`, height: 8, borderRadius: 4, backgroundColor: color }} />
    </View>
  );
}

function Kpi({ value, label, color = FAM.text }: { value: string; label: string; color?: string }) {
  return (
    <Card style={{ flex: 1, padding: 12, gap: 2 }}>
      <Text style={{ fontSize: 22, fontWeight: '700', color }}>{value}</Text>
      <Text style={[s.sub, { fontSize: 12 }]}>{label}</Text>
    </Card>
  );
}
