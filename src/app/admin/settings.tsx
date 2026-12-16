// A08 Настройки и правила — показывает правила студии из одного источника (studio-rules.ts).
import { ScrollView, Text, View } from 'react-native';

import { FAM } from '@/constants/fam';
import { PRICES, STUDIO_RULES as R } from '@/constants/studio-rules';
import { Card, Header, Screen, s } from '@/features/admin/ui';

const RULES: [string, string][] = [
  ['Срок абонемента', `${R.membershipDays} дн.`],
  ['Активация', `первая запись, не позже ${R.activationMaxDays} дн. после покупки`],
  ['Отмена без списания', `за ${R.cancelBeforeHours} ч`],
  ['Запись закрывается', `за ${R.bookingClosesHours} ч до начала`],
  ['Бонус', `${R.bonusStreak} подряд одного стиля → ${R.bonusStreak + 1}-е бесплатно`],
  ['Заморозка', `только абонемент на ${R.freezeOnlyLessons}, до ${R.freezeMaxDays} дн.`],
  ['Студия отменила', `+${R.studioCancelBonusLessons} занятие и +${R.studioCancelExtendDays} дн.`],
  ['Замена тренера', 'занятие состоялось'],
  ['Неотмеченная запись', 'списывается'],
  ['Возврат денег', 'нет'],
];

export default function AdminSettings() {
  return (
    <Screen>
      <Header title="Настройки" over="Правила студии" />
      <ScrollView contentContainerStyle={s.content}>
        <Card>
          {RULES.map(([k, v]) => <Line key={k} k={k} v={v} />)}
        </Card>
        <Text style={{ fontSize: 15, fontWeight: '600', color: FAM.text }}>Цены</Text>
        <Card>
          <Line k="Ветеран · 8 / 4" v={`₪${PRICES.veteran[8]} / ₪${PRICES.veteran[4]}`} />
          <Line k="Новый прайс · 8 / 4" v={`₪${PRICES.new[8]} / ₪${PRICES.new[4]}`} />
          <Line k="Пробное / разовое" v={`₪${PRICES.trial} / ₪${PRICES.single}`} />
          <Line k="Второй стиль 8+8 / 8+4 / 4+4" v={`₪${PRICES.secondStyle['8+8']} / ₪${PRICES.secondStyle['8+4']} / ₪${PRICES.secondStyle['4+4']}`} />
        </Card>
      </ScrollView>
    </Screen>
  );
}

function Line({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Text style={[s.sub, { flex: 1 }]}>{k}</Text>
      <Text style={{ fontSize: 13, fontWeight: '600', color: FAM.text, flex: 1, textAlign: 'right' }}>{v}</Text>
    </View>
  );
}
