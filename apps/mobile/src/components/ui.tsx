import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text as RNText, TextInput, View, type TextProps, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, space, type } from '../theme/tokens';

type Variant = keyof typeof type;

export function Text({ variant = 'body', color = colors.text, style, ...rest }: TextProps & { variant?: Variant; color?: string }) {
  return <RNText {...rest} style={[type[variant], { color, textAlign: 'auto' }, style]} />;
}

export function Screen({ children, scroll = true, title }: { children?: ReactNode; scroll?: boolean; title?: string }) {
  const body = (
    <>
      {title ? <Text variant="display" style={{ marginBottom: space.lg }}>{title}</Text> : null}
      {children}
    </>
  );
  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      {scroll ? <ScrollView contentContainerStyle={s.content}>{body}</ScrollView> : <View style={s.content}>{body}</View>}
    </SafeAreaView>
  );
}

export function Card({ children, style, dark }: { children: ReactNode; style?: ViewStyle; dark?: boolean }) {
  return <View style={[s.card, dark && { backgroundColor: colors.primary }, style]}>{children}</View>;
}

export function Button({ title, onPress, kind = 'primary', disabled }: { title: string; onPress?: () => void; kind?: 'primary' | 'ghost'; disabled?: boolean }) {
  const primary = kind === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [s.button, primary ? s.buttonPrimary : s.buttonGhost, (pressed || disabled) && { opacity: 0.6 }]}
    >
      <Text variant="headline" color={primary ? colors.surface : colors.primary}>{title}</Text>
    </Pressable>
  );
}

export function Input(props: React.ComponentProps<typeof TextInput>) {
  return <TextInput placeholderTextColor={colors.muted} {...props} style={[s.input, type.body, props.style]} />;
}

export function Chip({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'success' | 'warning' | 'danger' }) {
  const fg = { neutral: colors.muted, success: colors.success, warning: colors.warning, danger: colors.danger }[tone];
  return (
    <View style={[s.chip, { backgroundColor: fg + '22' }]}>
      <Text variant="caption" color={fg} style={{ fontFamily: type.overline.fontFamily }}>{label}</Text>
    </View>
  );
}

export function ProgressBar({ value, color = colors.success, track = colors.line }: { value: number; color?: string; track?: string }) {
  return (
    <View style={[s.track, { backgroundColor: track }]}>
      <View style={[s.fill, { width: `${Math.min(100, Math.max(0, value * 100))}%`, backgroundColor: color }]} />
    </View>
  );
}

/** Placeholder for screens that exist in Figma but are not built yet. */
export function TodoScreen({ title, figma, todo }: { title: string; figma: string; todo: string[] }) {
  return (
    <Screen title={title}>
      <Card>
        <Text variant="overline" color={colors.muted}>FIGMA · {figma}</Text>
        {todo.map((item) => (
          <Text key={item} style={{ marginTop: space.sm }}>• {item}</Text>
        ))}
      </Card>
    </Screen>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.xl, paddingBottom: 48 },
  card: { backgroundColor: colors.surface, borderRadius: radius.md, padding: space.lg, marginBottom: space.md },
  button: { height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginTop: space.md },
  buttonPrimary: { backgroundColor: colors.primary },
  buttonGhost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.primary },
  input: { height: 52, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, paddingHorizontal: space.lg, color: colors.text, marginTop: space.sm },
  chip: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill, marginTop: space.xs, marginEnd: space.xs },
  track: { height: 6, borderRadius: 3, overflow: 'hidden', marginTop: space.md },
  fill: { height: 6, borderRadius: 3 },
});
