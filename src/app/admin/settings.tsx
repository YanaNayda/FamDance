// A08 Настройки: язык, кто администратор, правила и цены студии.
// Правила и цены можно менять; «Сохранить» записывает их на устройство (потом — в Supabase).
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';

import { FAM } from '@/constants/fam';
import { DEFAULT_PRICES, DEFAULT_RULES, type BooleanRuleKey, type NumericRuleKey, type Prices, type Rules } from '@/constants/studio-rules';
import { LanguageSwitcher } from '@/features/admin/language-switcher';
import { useAdmin, type Profile } from '@/features/admin/store';
import { Button, Card, Chip, Field, Header, Icon, Screen, s } from '@/features/admin/ui';
import { useI18n } from '@/i18n';
import type { TKey } from '@/i18n/translations';

const NUMERIC_RULES: NumericRuleKey[] = [
  'membershipDays', 'activationMaxDays', 'cancelBeforeHours', 'bookingClosesHours',
  'bonusStreak', 'freezeMaxDays', 'studioCancelBonusLessons', 'studioCancelExtendDays', 'defaultCapacity',
];
const BOOLEAN_RULES: BooleanRuleKey[] = ['teacherReplacementCounts', 'unmarkedBookingIsCharged', 'trialOncePerStudent', 'allowPrepurchase', 'refundsAllowed'];
const PRICE_KEYS = Object.keys(DEFAULT_PRICES) as (keyof Prices)[];

export default function AdminSettings() {
  const { t } = useI18n();
  const admin = useAdmin();
  const { mode, signOut } = admin;
  const [rules, setRules] = useState<Rules>(admin.rules);
  const [prices, setPrices] = useState<Prices>(admin.prices);
  const [profile, setProfile] = useState<Profile>(admin.profile);
  const [saved, setSaved] = useState(false);

  const dirty =
    JSON.stringify(rules) !== JSON.stringify(admin.rules) ||
    JSON.stringify(prices) !== JSON.stringify(admin.prices) ||
    JSON.stringify(profile) !== JSON.stringify(admin.profile);

  const touch = () => setSaved(false);

  async function save() {
    await admin.saveSettings(rules, prices, profile);
    setSaved(true);
  }

  function reset() {
    setRules(DEFAULT_RULES);
    setPrices(DEFAULT_PRICES);
    touch();
  }

  return (
    <Screen>
      <Header title={t('tabs.settings')} over={t('settings.over')} />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {/* Язык */}
        <View style={[s.row, { gap: 8 }]}>
          <Icon name="globe" size={18} />
          <Text style={s.section}>{t('lang.label')}</Text>
        </View>
        <LanguageSwitcher />

        {/* Кто администратор */}
        <View style={[s.row, { gap: 8, marginTop: 8 }]}>
          <Icon name="person" size={18} />
          <Text style={s.section}>{t('settings.profile')}</Text>
        </View>
        <Card>
          <Field label={t('settings.adminName')} value={profile.adminName} onChangeText={(v) => { setProfile((p) => ({ ...p, adminName: v })); touch(); }} />
          <Field label={t('settings.studioName')} value={profile.studioName} onChangeText={(v) => { setProfile((p) => ({ ...p, studioName: v })); touch(); }} />
        </Card>

        {/* Правила */}
        <Text style={[s.section, { marginTop: 8 }]}>{t('settings.rules')}</Text>
        <Card>
          {NUMERIC_RULES.map((k) => (
            <Stepper key={k} label={t(`rule.${k}` as TKey)} value={rules[k]} onChange={(v) => { setRules((r) => ({ ...r, [k]: v })); touch(); }} />
          ))}
          {BOOLEAN_RULES.map((k) => (
            <View key={k} style={[s.row, { justifyContent: 'space-between' }]}>
              <Text style={[s.sub, { flex: 1, color: FAM.text }]}>{t(`rule.${k}` as TKey)}</Text>
              <Switch value={rules[k]} onValueChange={(v) => { setRules((r) => ({ ...r, [k]: v })); touch(); }} trackColor={{ true: FAM.primary }} />
            </View>
          ))}
        </Card>

        <Text style={[s.sub, { fontSize: 12 }]}>{t('rule.note')}</Text>

        {/* Цены */}
        <Text style={[s.section, { marginTop: 8 }]}>{t('settings.prices')}</Text>
        <Card>
          {PRICE_KEYS.map((k) => (
            <View key={k} style={[s.row, { justifyContent: 'space-between' }]}>
              <Text style={[s.sub, { flex: 1, color: FAM.text }]}>{t(`price.${k}` as TKey)}</Text>
              <View style={[s.row, { gap: 4 }]}>
                <Text style={{ color: FAM.muted }}>₪</Text>
                <TextInput
                  value={String(prices[k])}
                  keyboardType="number-pad"
                  onChangeText={(v) => { setPrices((p) => ({ ...p, [k]: Number(v.replace(/\D/g, '')) || 0 })); touch(); }}
                  style={[s.input, { width: 80, textAlign: 'center', paddingVertical: 6 }]}
                />
              </View>
            </View>
          ))}
        </Card>

        {/* Залы, бизнесы, стили — сохраняются сразу */}
        <HallsAndStyles />

        {dirty ? <Text style={{ color: FAM.warning, fontSize: 13, textAlign: 'center' }}>{t('settings.unsaved')}</Text> : null}
        {saved && !dirty ? <Text style={{ color: FAM.success, fontSize: 13, textAlign: 'center', fontWeight: '600' }}>{t('settings.saved')}</Text> : null}
        <Button label={t('settings.save')} onPress={save} disabled={!dirty} />
        <Button label={t('settings.reset')} kind="secondary" onPress={reset} />

        {/* Админ может открыть разделы других ролей — посмотреть, что видят преподаватель и ученица */}
        <Text style={s.section}>{t('settings.viewAs')}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Button label={t('role.teacher')} kind="secondary" onPress={() => router.push('/teacher' as Href)} /></View>
          <View style={{ flex: 1 }}><Button label={t('role.student')} kind="secondary" onPress={() => router.push('/student' as Href)} /></View>
        </View>
        {mode === 'live' ? <Button label={t('auth.signOut')} kind="secondary" onPress={signOut} /> : null}
      </ScrollView>
    </Screen>
  );
}

function Stepper({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const btn = { width: 32, height: 32, borderRadius: 16, backgroundColor: FAM.bg, alignItems: 'center' as const, justifyContent: 'center' as const };
  return (
    <View style={[s.row, { justifyContent: 'space-between' }]}>
      <Text style={[s.sub, { flex: 1, color: FAM.text }]}>{label}</Text>
      <View style={[s.row, { gap: 8 }]}>
        <Pressable style={btn} onPress={() => onChange(Math.max(0, value - 1))}><Icon name="minus" size={16} /></Pressable>
        <Text style={{ minWidth: 28, textAlign: 'center', fontSize: 16, fontWeight: '600', color: FAM.text }}>{value}</Text>
        <Pressable style={btn} onPress={() => onChange(value + 1)}><Icon name="plus" size={16} /></Pressable>
      </View>
    </View>
  );
}

// Залы (каждый привязан к одному бизнесу — отдельный счёт Grow), бизнесы и стили
function HallsAndStyles() {
  const { t, pick } = useI18n();
  const { halls, businesses, styles, addHall, removeHall, setHallBusiness, setHallTelegram, renameBusiness, addStyle, removeStyle } = useAdmin();
  const [hallName, setHallName] = useState('');
  const [styleName, setStyleName] = useState('');
  return (
    <>
      <Text style={[s.section, { marginTop: 8 }]}>{t('settings.businesses')}</Text>
      <Card>
        {businesses.map((b) => (
          <Field key={b.id} label={t('settings.business')} value={b.name} onChangeText={(v) => renameBusiness(b.id, v)} />
        ))}
      </Card>

      <Text style={[s.section, { marginTop: 8 }]}>{t('settings.halls')}</Text>
      <Text style={[s.sub, { fontSize: 12 }]}>{t('settings.hallsHint')} {t('settings.telegramHint')}</Text>
      <Card>
        {halls.map((h) => (
          <View key={h.id} style={{ gap: 6 }}>
            <View style={[s.row, { justifyContent: 'space-between' }]}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: h.color }} />
              <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: FAM.text }}>{pick(h.name)}</Text>
              <Pressable onPress={() => removeHall(h.id)} hitSlop={8}><Icon name="trash" size={18} color={FAM.danger} /></Pressable>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {businesses.map((b) => <Chip key={b.id} label={b.name} active={h.business === b.id} onPress={() => setHallBusiness(h.id, b.id)} />)}
            </View>
            <TextInput value={h.telegramChatId ?? ''} onChangeText={(v) => setHallTelegram(h.id, v)} placeholder={t('settings.telegramChat')}
              placeholderTextColor={FAM.lilac} keyboardType="numbers-and-punctuation" autoCapitalize="none" style={s.input} />
          </View>
        ))}
        <View style={[s.row, { gap: 8 }]}>
          <TextInput value={hallName} onChangeText={setHallName} placeholder={t('settings.hallName')} placeholderTextColor={FAM.lilac} style={[s.input, { flex: 1 }]} />
          <Button label={t('settings.addStyle')} kind="secondary" disabled={!hallName.trim()}
            onPress={() => { addHall(hallName, businesses[0]?.id ?? ''); setHallName(''); }} />
        </View>
      </Card>

      <Text style={[s.section, { marginTop: 8 }]}>{t('settings.styles')}</Text>
      <Card>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {styles.map((x) => (
            <Pressable key={x} onPress={() => removeStyle(x)} style={[s.row, { gap: 4, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, backgroundColor: FAM.bg }]}>
              <Text style={{ color: FAM.text, fontSize: 13 }}>{x}</Text>
              <Icon name="x" size={14} color={FAM.muted} />
            </Pressable>
          ))}
        </View>
        <View style={[s.row, { gap: 8 }]}>
          <TextInput value={styleName} onChangeText={setStyleName} placeholder={t('settings.styleName')} placeholderTextColor={FAM.lilac} style={[s.input, { flex: 1 }]} />
          <Button label={t('settings.addStyle')} kind="secondary" disabled={!styleName.trim()}
            onPress={() => { addStyle(styleName); setStyleName(''); }} />
        </View>
      </Card>
    </>
  );
}
