// Мелкие общие компоненты админки по дизайну Figma (Rubik-стиль, скругления 14–22).
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FAM, type FamColor } from '@/constants/fam';

// Иконки пока символами — без лишних зависимостей. Позже заменить на пакет иконок.
const GLYPH = {
  bell: '🔔', plus: '+', snow: '❄', clock: '⏱', alert: '⚠', send: '✉', chev: '›',
  edit: '✎', search: '⌕', swap: '⇄', x: '✕', check: '✓',
} as const;
export type IconName = keyof typeof GLYPH;

export function Icon({ name, color = FAM.primary, size = 18 }: { name: IconName; color?: string; size?: number }) {
  return <Text style={{ color, fontSize: size, lineHeight: size * 1.2, textAlign: 'center' }}>{GLYPH[name]}</Text>;
}

export function Screen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView edges={['top']} style={s.screen}>
      {children}
    </SafeAreaView>
  );
}

export function Header({ title, over, right }: { title: string; over?: string; right?: ReactNode }) {
  return (
    <View style={s.header}>
      <View style={{ flex: 1 }}>
        {over ? <Text style={s.over}>{over}</Text> : null}
        <Text style={s.title}>{title}</Text>
      </View>
      {right}
    </View>
  );
}

export function RoundButton({ icon, onPress }: { icon: IconName; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={s.roundBtn} hitSlop={8}>
      <Icon name={icon} size={20} />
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

export function Avatar({ initials, color }: { initials: string; color: string }) {
  return (
    <View style={[s.avatar, { backgroundColor: color }]}>
      <Text style={s.avatarText}>{initials}</Text>
    </View>
  );
}

export function Button({ label, kind = 'primary', onPress }: { label: string; kind?: 'primary' | 'danger' | 'secondary'; onPress?: () => void }) {
  const filled = kind !== 'secondary';
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        filled ? { backgroundColor: kind === 'danger' ? FAM.danger : FAM.primary } : { borderWidth: 1, borderColor: FAM.primary },
        pressed && { opacity: 0.8 },
      ]}>
      <Text style={[s.btnText, { color: filled ? FAM.white : FAM.primary }]}>{label}</Text>
    </Pressable>
  );
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: FAM.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 6, paddingBottom: 10, gap: 12 },
  over: { fontSize: 12, color: FAM.muted },
  title: { fontSize: 26, fontWeight: '700', color: FAM.text },
  roundBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: FAM.surface, alignItems: 'center', justifyContent: 'center' },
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
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: FAM.white, fontWeight: '600', fontSize: 15 },
  btn: { borderRadius: 14, paddingVertical: 15, paddingHorizontal: 18, alignItems: 'center', alignSelf: 'stretch' },
  btnText: { fontSize: 16, fontWeight: '600' },
  sub: { fontSize: 13, color: FAM.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  listItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 14, backgroundColor: FAM.surface },
  content: { padding: 20, paddingTop: 4, gap: 12, paddingBottom: 40 },
});
