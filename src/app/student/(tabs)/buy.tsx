// S08–S10 Покупка абонемента — МАКЕТ: кнопки оплаты ничего не списывают и данные карты не спрашивают.
// TODO: create_payment → страница Grow бизнеса этого зала; абонемент создаёт webhook, а цену считает сервер.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { FAM } from '@/constants/fam';
import { DEFAULT_PRICES, DEFAULT_RULES, membershipPrice } from '@/constants/studio-rules';
import { HALLS, STYLES } from '@/features/admin/mock-data';
import { Button, Card, Chip, Header, Icon, s, Screen, Segmented, Sheet } from '@/features/admin/ui';
import { DEMO_STUDENT, hallById } from '@/features/classes/demo-data';
import { Line } from '@/features/classes/line';
import { effectiveStatus } from '@/features/classes/rules';
import { useStudent } from '@/features/student/store';
import { useI18n } from '@/i18n';

type Plan = 4 | 8;
type Method = 'google' | 'apple' | 'card' | 'bit';

const METHODS: { key: Method; bg: string; fg: string; border: string }[] = [
  { key: 'google', bg: FAM.white, fg: '#3C4043', border: '#747775' },
  { key: 'apple', bg: '#000000', fg: FAM.white, border: '#000000' },
  { key: 'card', bg: FAM.primary, fg: FAM.white, border: FAM.primary },
  { key: 'bit', bg: '#0B7A8C', fg: FAM.white, border: '#0B7A8C' },
];

export default function Buy() {
  const { t, pick } = useI18n();
  const { subscriptions, buy } = useStudent();
  const [now] = useState(() => new Date());
  // Сразу предлагаем продлить абонемент, который закончится первым
  const [renew] = useState(() => [...subscriptions].sort((a, b) => a.lessonsLeft - b.lessonsLeft)[0]);
  const [style, setStyle] = useState(renew?.styleId ?? STYLES[0]);
  const [hall, setHall] = useState(renew?.hallId ?? HALLS[0].id);
  const [plan, setPlan] = useState<Plan>(8);
  const [method, setMethod] = useState<Method | null>(null);
  const [paid, setPaid] = useState(false);

  // Скидка на второй стиль — как в админке: есть действующий абонемент на ДРУГОЙ стиль
  const other = subscriptions.find((m) => m.styleId !== style && m.lessonsLeft > 0 && effectiveStatus(m, now) !== 'expired');
  const second = other ? { firstPlan: other.lessonsTotal as Plan } : null;
  const priceOf = (p: Plan) => membershipPrice(DEFAULT_PRICES, DEMO_STUDENT.veteran, p, second);
  const fullPriceOf = (p: Plan) => membershipPrice(DEFAULT_PRICES, DEMO_STUDENT.veteran, p, null);
  const planLabel = (p: Plan) => (p === 4 ? t('buy.classes4') : t('buy.classes', { n: p }));
  const methodLabel = (m: Method) => (m === 'google' ? 'Google Pay' : m === 'apple' ? 'Apple Pay' : m === 'card' ? t('buy.card') : t('pay.bit'));

  const close = () => { setMethod(null); setPaid(false); };
  // Цена в окне не должна меняться после «оплаты» (новый абонемент влияет на скидку)
  const [charged, setCharged] = useState(0);
  const pay = () => {
    setCharged(priceOf(plan));
    buy({ styleId: style, hallId: hall, lessons: plan });
    setPaid(true);
  };

  return (
    <Screen>
      <Header title={t('buy.title')} />
      <ScrollView contentContainerStyle={s.content}>
        <Line style={s.section}>{t('card.style')}</Line>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {STYLES.map((x) => <Chip key={x} label={x} active={x === style} onPress={() => setStyle(x)} />)}
        </View>

        <Line style={s.section}>{t('card.hall')}</Line>
        <Segmented value={hall} onChange={setHall} options={HALLS.map((h) => ({ key: h.id, label: pick(h.name) }))} />

        <Line style={s.section}>{t('buy.plan')}</Line>
        {([8, 4] as const).map((p) => {
          const on = p === plan;
          return (
            <Pressable key={p} accessibilityRole="radio" aria-checked={on} onPress={() => setPlan(p)}>
              <Card style={{ borderWidth: 2, borderColor: on ? FAM.primary : 'transparent' }}>
                <View style={s.row}>
                  <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? FAM.primary : FAM.lilac, alignItems: 'center', justifyContent: 'center' }}>
                    {on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: FAM.primary }} /> : null}
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Line style={[s.section, { marginTop: 0 }]}>{planLabel(p)}</Line>
                    <Line style={s.sub}>{t('buy.validity', { n: DEFAULT_RULES.membershipDays })} · {t('buy.perClass', { n: +(priceOf(p) / p).toFixed(1) })}</Line>
                    {second ? <Line style={[s.sub, { color: FAM.success }]}>{t('card.secondDiscount')}</Line> : null}
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontSize: 22, fontWeight: '700', color: FAM.primary }}>₪{priceOf(p)}</Text>
                    {second ? <Text style={[s.sub, { textDecorationLine: 'line-through' }]}>₪{fullPriceOf(p)}</Text> : null}
                  </View>
                </View>
              </Card>
            </Pressable>
          );
        })}

        <Line style={s.section}>{t('buy.payWith')}</Line>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {METHODS.map((m) => (
            <Pressable
              key={m.key}
              accessibilityRole="button"
              onPress={() => setMethod(m.key)}
              style={({ pressed }) => ({
                flexGrow: 1, flexBasis: '45%', height: 52, borderRadius: 14, borderWidth: 1, borderColor: m.border, backgroundColor: m.bg,
                flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1,
              })}>
              {m.key === 'card' ? <Icon name="card" color={m.fg} /> : null}
              <Text style={{ color: m.fg, fontSize: 16, fontWeight: '600' }}>{methodLabel(m.key)}</Text>
            </Pressable>
          ))}
        </View>
        <Line style={s.sub}>{t('buy.demo')}</Line>
      </ScrollView>

      <Sheet
        visible={method !== null}
        onClose={close}
        title={paid ? t('buy.done') : method ? methodLabel(method) : ''}
        sub={`${planLabel(plan)} · ${style} · ${pick(hallById(hall).name)}`}>
        <Text style={{ fontSize: 32, fontWeight: '700', color: paid ? FAM.success : FAM.primary, textAlign: 'center' }}>
          ₪{paid ? charged : priceOf(plan)}{paid ? ' ✓' : ''}
        </Text>
        <Text style={[s.sub, { textAlign: 'center' }]}>{t('buy.demo')}</Text>
        {paid ? (
          <Button label={t('buy.toHome')} onPress={() => { close(); router.navigate('/student'); }} />
        ) : (
          <Button label={t('buy.confirm', { n: priceOf(plan) })} onPress={pay} />
        )}
      </Sheet>
    </Screen>
  );
}
