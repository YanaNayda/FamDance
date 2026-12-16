// Календарь на месяц: точки — занятия (цвет зала), нажатие на день выбирает его.
// Неделя начинается с воскресенья. Порядок дней в иврите разворачивается сам (направление задано в корне).
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { FAM } from '@/constants/fam';
import { HALLS } from '@/features/admin/mock-data';
import { Card, Icon, s } from '@/features/admin/ui';
import { useI18n } from '@/i18n';

import { sameDay, type DemoClass } from './demo-data';
import { useFormat } from './format';

type Props = {
  classes: DemoClass[];
  selected: Date;
  onSelect: (d: Date) => void;
  /** Занятия, на которые ученица записана: день отмечается зелёным */
  bookedIds?: string[];
};

export function MonthCalendar({ classes, selected, onSelect, bookedIds = [] }: Props) {
  const { t, pick, isRTL } = useI18n();
  const f = useFormat();
  const [today] = useState(() => new Date());
  const [offset, setOffset] = useState(0); // 0 — текущий месяц; данные есть на месяц назад и вперёд
  const first = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: first.getDay() }, () => null),
    ...Array.from({ length: count }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1)),
  ];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));

  const go = (next: number) => {
    setOffset(next);
    onSelect(next === 0 ? today : new Date(today.getFullYear(), today.getMonth() + next, 1));
  };
  const arrow = (step: 1 | -1) => {
    const next = offset + step;
    const disabled = Math.abs(next) > 1;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(step === 1 ? 'calendar.next' : 'calendar.prev')}
        disabled={disabled}
        hitSlop={10}
        onPress={() => go(next)}
        style={{ padding: 4, opacity: disabled ? 0.25 : 1 }}>
        <Icon name={(step === 1) === isRTL ? 'chevB' : 'chevF'} />
      </Pressable>
    );
  };

  return (
    <Card>
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        {arrow(-1)}
        <Text style={[s.section, { marginTop: 0 }]}>{f.month(first)}</Text>
        {arrow(1)}
      </View>
      <View style={{ flexDirection: 'row' }}>
        {weeks[1].map((d) => (
          <Text key={d!.getDay()} style={{ flex: 1, textAlign: 'center', fontSize: 12, color: FAM.muted }}>{f.weekday(d!)}</Text>
        ))}
      </View>
      <View>
        {weeks.map((week, w) => (
          <View key={w} style={{ flexDirection: 'row' }}>
            {week.map((d, i) => {
              if (!d) return <View key={i} style={{ flex: 1 }} />;
              const list = classes.filter((c) => c.status === 'scheduled' && sameDay(c.startsAt, d));
              const halls = HALLS.filter((h) => list.some((c) => c.hallId === h.id));
              const booked = list.some((c) => bookedIds.includes(c.id));
              const on = sameDay(d, selected);
              return (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  aria-selected={on}
                  accessibilityLabel={`${f.dayHeader(d)}, ${t('calendar.classes', { n: list.length })}`}
                  onPress={() => onSelect(d)}
                  style={{ flex: 1, alignItems: 'center', paddingVertical: 3, gap: 3 }}>
                  <View
                    style={{
                      width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center',
                      backgroundColor: on ? FAM.primary : booked ? FAM.success + '24' : 'transparent',
                      borderWidth: sameDay(d, today) ? 1.5 : 0, borderColor: FAM.primary,
                    }}>
                    <Text style={{ fontSize: 14, fontWeight: list.length ? '600' : '400', color: on ? FAM.white : list.length ? FAM.text : FAM.lilac }}>
                      {d.getDate()}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 3, height: 5 }}>
                    {halls.map((h) => <View key={h.id} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: h.color }} />)}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {[
          ...HALLS.map((h) => ({ key: h.id, color: h.color, label: pick(h.name) })),
          ...(bookedIds.length ? [{ key: 'booked', color: FAM.success, label: t('home.booked') }] : []),
        ].map((x) => (
          <View key={x.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View style={[s.dot, { backgroundColor: x.color }]} />
            <Text style={[s.sub, { fontSize: 12 }]}>{x.label}</Text>
          </View>
        ))}
      </View>
    </Card>
  );
}
