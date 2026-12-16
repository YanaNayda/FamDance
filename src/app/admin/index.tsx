// A01 Обзор: выручка, ключевые цифры, «Требует внимания».
import { ScrollView, Text, View } from 'react-native';

import { FAM } from '@/constants/fam';
import { OVERVIEW } from '@/features/admin/mock-data';
import { Badge, Card, Header, Icon, RoundButton, Screen, s } from '@/features/admin/ui';

const shekel = (n: number) => '₪' + n.toLocaleString('en-US');

export default function AdminOverview() {
  const o = OVERVIEW;
  return (
    <Screen>
      <Header title="FAM Admin" over={o.date} right={<RoundButton icon="bell" />} />
      <ScrollView contentContainerStyle={s.content}>
        {/* Выручка */}
        <View style={{ backgroundColor: FAM.primary, borderRadius: 22, padding: 18, gap: 8 }}>
          <Text style={{ fontSize: 11, fontWeight: '600', color: FAM.lilac }}>ВЫРУЧКА · {o.revenue.month}</Text>
          <Text style={{ fontSize: 34, fontWeight: '700', color: FAM.white }}>{shekel(o.revenue.total)}</Text>
          <View style={s.row}>
            <HallRevenue color={FAM.hallBY} name="Бат-Ям" value={shekel(o.revenue.BY)} />
            <HallRevenue color={FAM.hallPT} name="Петах-Тиква" value={shekel(o.revenue.PT)} />
          </View>
        </View>

        {/* Цифры дня */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Kpi value={o.activeMemberships} label="активных абонементов" />
          <Kpi value={o.classesToday} label="занятия сегодня" />
          <Kpi value={o.bookedToday} label="записей сегодня" />
        </View>

        <Text style={{ fontSize: 15, fontWeight: '600', color: FAM.text, marginTop: 4 }}>Требует внимания</Text>
        {o.alerts.map((a) => (
          <View key={a.id} style={s.listItem}>
            <View style={{ width: 34, height: 34, borderRadius: 12, backgroundColor: FAM.bg, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={a.icon} color={FAM[a.tone]} />
            </View>
            <Text style={{ flex: 1, fontSize: 13, fontWeight: '500', color: FAM.text }}>{a.text}</Text>
            {'action' in a ? <Badge label={a.action} tone="primary" /> : <Icon name="chev" color={FAM.muted} />}
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

function HallRevenue({ color, name, value }: { color: string; name: string; value: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
        <Text style={{ fontSize: 12, color: FAM.lilac }}>{name}</Text>
      </View>
      <Text style={{ fontSize: 16, fontWeight: '600', color: FAM.white }}>{value}</Text>
    </View>
  );
}

function Kpi({ value, label }: { value: number; label: string }) {
  return (
    <Card style={{ flex: 1, padding: 12, gap: 2 }}>
      <Text style={{ fontSize: 22, fontWeight: '700', color: FAM.text }}>{value}</Text>
      <Text style={[s.sub, { fontSize: 12 }]}>{label}</Text>
    </Card>
  );
}
