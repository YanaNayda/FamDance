// Общие компоненты админки по дизайну Figma.
// Иконки — expo-symbols: SF Symbols на iPhone, Material Symbols на Android и в браузере.
import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ColorValue, type KeyboardTypeOptions, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { SFSymbol } from 'sf-symbols-typescript';

import { FAM, type FamColor } from '@/constants/fam';
import { useI18n } from '@/i18n';

// имя в приложении → [iOS SF Symbol, Android/web Material Symbol]
const ICONS = {
  grid: ['square.grid.2x2', 'dashboard'],
  calendar: ['calendar', 'calendar_month'],
  users: ['person.2', 'group'],
  chart: ['chart.bar', 'bar_chart'],
  sliders: ['slider.horizontal.3', 'tune'],
  teacher: ['person.crop.rectangle', 'badge'],
  bell: ['bell', 'notifications'],
  plus: ['plus', 'add'],
  minus: ['minus', 'remove'],
  snow: ['snowflake', 'ac_unit'],
  clock: ['clock', 'schedule'],
  alert: ['exclamationmark.triangle', 'warning'],
  send: ['paperplane', 'send'],
  chevF: ['chevron.right', 'chevron_right'],
  chevB: ['chevron.left', 'chevron_left'],
  edit: ['pencil', 'edit'],
  search: ['magnifyingglass', 'search'],
  swap: ['arrow.left.arrow.right', 'swap_horiz'],
  x: ['xmark', 'close'],
  check: ['checkmark', 'check'],
  globe: ['globe', 'language'],
  person: ['person', 'person'],
  personAdd: ['person.badge.plus', 'person_add'],
  photo: ['camera', 'add_a_photo'],
  trash: ['trash', 'delete'],
  mail: ['envelope', 'mail'],
  phone: ['phone', 'call'],
  home: ['house', 'home'],
  bag: ['bag', 'shopping_bag'],
  card: ['creditcard', 'credit_card'],
} as const satisfies Record<string, readonly [SFSymbol, string]>;
export type IconName = keyof typeof ICONS | 'chev';

export function Icon({ name, color = FAM.primary, size = 20 }: { name: IconName; color?: ColorValue; size?: number }) {
  const { isRTL } = useI18n();
  // «стрелка вперёд» в иврите смотрит влево
  const key = name === 'chev' ? (isRTL ? 'chevB' : 'chevF') : name;
  const [ios, md] = ICONS[key];
   
  const android = md as any;
  return <SymbolView name={{ ios, android, web: android }} tintColor={color} size={size} />;
}

export function Screen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView edges={['top']} style={s.screen}>
      {children}
    </SafeAreaView>
  );
}

export function Header({ title, over, right }: { title: string; over?: string; right?: ReactNode }) {
  // направление — по языку, а не по первому символу (иначе «High Heels» в иврите уходит влево)
  const { isRTL } = useI18n();
  const dir = { alignSelf: 'flex-start', writingDirection: isRTL ? 'rtl' : 'ltr' } as const;
  return (
    <View style={s.header}>
      <View style={{ flex: 1 }}>
        {over ? <Text style={[s.over, dir]}>{over}</Text> : null}
        <Text style={[s.title, dir]}>{title}</Text>
      </View>
      {right ? <View style={{ flexDirection: 'row', gap: 8 }}>{right}</View> : null}
    </View>
  );
}

export function RoundButton({ icon, onPress, badge }: { icon: IconName; onPress?: () => void; badge?: number }) {
  return (
    <Pressable onPress={onPress} style={s.roundBtn} hitSlop={8}>
      <Icon name={icon} size={20} />
      {badge ? (
        <View style={s.dotBadge}>
          <Text style={{ color: FAM.white, fontSize: 10, fontWeight: '700' }}>{badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Badge({ label, tone }: { label: string; tone: FamColor }) {
  return (
    <View style={[s.badge, { backgroundColor: FAM[tone] + '24' }]}>
      <Text style={[s.badgeText, { color: FAM[tone] }]}>{label}</Text>
    </View>
  );
}

export function Chip({ label, active, dot, onPress }: { label: string; active?: boolean; dot?: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, active ? s.chipOn : s.chipOff]}>
      {dot ? <View style={[s.dot, { backgroundColor: dot }]} /> : null}
      <Text style={[s.chipText, { color: active ? FAM.white : FAM.text }]}>{label}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { key: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <View style={{ flexDirection: 'row', padding: 4, borderRadius: 14, backgroundColor: FAM.surface }}>
      {options.map((o) => (
        <Pressable key={o.key} onPress={() => onChange(o.key)} style={{ flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center', backgroundColor: value === o.key ? FAM.primary : 'transparent' }}>
          <Text style={{ fontSize: 13, fontWeight: '500', color: value === o.key ? FAM.white : FAM.text }}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Avatar({ initials, color, size = 40 }: { initials: string; color: string; size?: number }) {
  return (
    <View style={[s.avatar, { backgroundColor: color, width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[s.avatarText, { fontSize: size * 0.38 }]}>{initials}</Text>
    </View>
  );
}

export function Button({ label, kind = 'primary', onPress, disabled }: { label: string; kind?: 'primary' | 'danger' | 'secondary'; onPress?: () => void; disabled?: boolean }) {
  const filled = kind !== 'secondary';
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        filled ? { backgroundColor: kind === 'danger' ? FAM.danger : FAM.primary } : { borderWidth: 1, borderColor: kind === 'secondary' ? FAM.primary : FAM.danger },
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.8 },
      ]}>
      <Text style={[s.btnText, { color: filled ? FAM.white : FAM.primary }]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, value, onChangeText, keyboardType, placeholder }: { label: string; value: string; onChangeText: (v: string) => void; keyboardType?: KeyboardTypeOptions; placeholder?: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={[s.sub, { fontSize: 12 }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        placeholder={placeholder}
        placeholderTextColor={FAM.lilac}
        style={s.input}
      />
    </View>
  );
}

export function ProgressBar({ value, color = FAM.success, track = FAM.line }: { value: number; color?: string; track?: string }) {
  return (
    <View style={{ height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: track }}>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: color, width: `${Math.min(100, Math.max(0, value * 100))}%` }} />
    </View>
  );
}

// Нижняя панель (как A03): затемнение + карточка снизу
export function Sheet({ visible, onClose, title, sub, children }: { visible: boolean; onClose: () => void; title: string; sub?: string; children: ReactNode }) {
  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(28,18,32,0.55)' }} onPress={onClose} />
      <View style={s.sheet}>
        <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: FAM.line }} />
        <View style={[s.row, { alignItems: 'flex-start' }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 20, fontWeight: '700', color: FAM.text }}>{title}</Text>
            {sub ? <Text style={s.sub}>{sub}</Text> : null}
          </View>
          <Pressable onPress={onClose} hitSlop={10}><Icon name="x" color={FAM.muted} /></Pressable>
        </View>
        <ScrollView style={{ maxHeight: 520 }} contentContainerStyle={{ gap: 10 }}>{children}</ScrollView>
      </View>
    </Modal>
  );
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: FAM.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 6, paddingBottom: 10, gap: 12 },
  over: { fontSize: 12, color: FAM.muted, textAlign: 'auto' },
  title: { fontSize: 26, fontWeight: '700', color: FAM.text },
  roundBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: FAM.surface, alignItems: 'center', justifyContent: 'center' },
  dotBadge: { position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: FAM.danger, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  card: {
    backgroundColor: FAM.surface, borderRadius: 18, padding: 16, gap: 10,
    shadowColor: '#381240', shadowOpacity: 0.07, shadowRadius: 18, shadowOffset: { width: 0, height: 4 }, elevation: 2,
  },
  badge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10, alignSelf: 'flex-start' },
  badgeText: { fontSize: 11, fontWeight: '600' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 },
  chipOn: { backgroundColor: FAM.primary },
  chipOff: { backgroundColor: FAM.surface, borderWidth: 1, borderColor: FAM.line },
  chipText: { fontSize: 13, fontWeight: '500' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  avatar: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarText: { color: FAM.white, fontWeight: '600' },
  btn: { borderRadius: 14, paddingVertical: 15, paddingHorizontal: 18, alignItems: 'center', alignSelf: 'stretch' },
  btnText: { fontSize: 16, fontWeight: '600' },
  sub: { fontSize: 13, color: FAM.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  listItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 14, backgroundColor: FAM.surface },
  content: { padding: 20, paddingTop: 4, gap: 12, paddingBottom: 40 },
  input: { borderWidth: 1, borderColor: FAM.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: FAM.text, backgroundColor: FAM.surface },
  sheet: { backgroundColor: FAM.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, gap: 10, paddingBottom: 36 },
  section: { fontSize: 15, fontWeight: '600', color: FAM.text, marginTop: 4 },
});
