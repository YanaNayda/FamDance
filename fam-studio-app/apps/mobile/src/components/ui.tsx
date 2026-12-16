import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { colors, radius, space } from '@/lib/theme';
import { useAuth } from '@/lib/auth';

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const body = <View style={styles.inner}>{children}</View>;
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      {scroll ? <ScrollView contentContainerStyle={styles.scroll}>{body}</ScrollView> : body}
    </SafeAreaView>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return <Text style={styles.title} accessibilityRole="header">{children}</Text>;
}

export function Subtitle({ children }: { children: ReactNode }) {
  return <Text style={styles.subtitle}>{children}</Text>;
}

export function Muted({ children, style }: { children: ReactNode; style?: object }) {
  return <Text style={[styles.muted, style]}>{children}</Text>;
}

export function Card({ children, style, testID }: { children: ReactNode; style?: ViewStyle; testID?: string }) {
  return <View style={[styles.card, style]} testID={testID}>{children}</View>;
}

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

export function Button({ label, onPress, variant = 'primary', disabled, busy, testID }: {
  label: string; onPress: () => void; variant?: Variant; disabled?: boolean; busy?: boolean; testID?: string;
}) {
  const bg = { primary: colors.primary, secondary: colors.accent, danger: colors.danger, ghost: 'transparent' }[variant];
  const fg = variant === 'ghost' ? colors.primary : variant === 'secondary' ? colors.primary : colors.white;
  return (
    <Pressable
      accessibilityRole="button"
      testID={testID}
      onPress={onPress}
      disabled={disabled || busy}
      style={({ pressed }) => [styles.button, { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 }, variant === 'ghost' && styles.ghost]}
    >
      {busy ? <ActivityIndicator color={fg} /> : <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>}
    </Pressable>
  );
}

export function Field({ label, error, hint, testID, ...props }: TextInputProps & { label: string; error?: string | null; hint?: string }) {
  return (
    <View style={{ gap: space(1) }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.muted}
        style={[styles.input, error ? styles.inputError : null]}
        accessibilityLabel={label}
        aria-invalid={!!error}
        testID={testID}
        {...props}
      />
      {error ? (
        <Text style={styles.fieldError} accessibilityLiveRegion="polite" testID={testID ? `${testID}-error` : undefined}>{error}</Text>
      ) : hint ? (
        <Text style={styles.muted}>{hint}</Text>
      ) : null}
    </View>
  );
}

export function Chips<T extends string>({ options, value, onChange, testIDPrefix }: {
  options: { value: T; label: string }[]; value: T | null; onChange: (v: T) => void; testIDPrefix?: string;
}) {
  return (
    <View style={styles.chips}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            testID={testIDPrefix ? `${testIDPrefix}-${o.label}` : undefined}
            onPress={() => onChange(o.value)}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Banner({ text, tone = 'info' }: { text: string | null; tone?: 'info' | 'success' | 'error' }) {
  if (!text) return null;
  const color = { info: colors.primary, success: colors.success, error: colors.danger }[tone];
  return (
    <View style={[styles.banner, { borderColor: color }]} accessibilityLiveRegion="polite">
      <Text style={{ color }}>{text}</Text>
    </View>
  );
}

export function Loading() {
  const { t } = useTranslation();
  return (
    <View style={{ padding: space(6), alignItems: 'center', gap: space(2) }}>
      <ActivityIndicator color={colors.primary} />
      <Muted>{t('common.loading')}</Muted>
    </View>
  );
}

export function LanguageSwitch() {
  const { i18n } = useTranslation();
  const { setLanguage } = useAuth();
  return (
    <Chips
      options={[{ value: 'en', label: 'English' }, { value: 'ru', label: 'Русский' }]}
      value={i18n.language as 'en' | 'ru'}
      onChange={(v) => setLanguage(v)}
      testIDPrefix="lang"
    />
  );
}

export function Brand() {
  return (
    <View style={styles.brand}>
      <View style={styles.hexagon}><Text style={styles.hexF}>F</Text></View>
      <Text style={styles.brandName}>FAM</Text>
      <Text style={styles.brandSub}>dance studio</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1 },
  inner: { padding: space(4), gap: space(3), width: '100%', maxWidth: 760, alignSelf: 'center' },
  title: { fontSize: 26, fontWeight: '700', color: colors.primary },
  subtitle: { fontSize: 18, fontWeight: '600', color: colors.primary, marginTop: space(2) },
  muted: { color: colors.muted, fontSize: 14 },
  card: { backgroundColor: colors.surface, borderRadius: radius, padding: space(4), gap: space(2) },
  button: { minHeight: 44, borderRadius: radius, paddingHorizontal: space(4), alignItems: 'center', justifyContent: 'center' },
  ghost: { borderWidth: 1, borderColor: colors.accent },
  buttonText: { fontSize: 16, fontWeight: '600' },
  label: { color: colors.text, fontWeight: '600' },
  input: {
    minHeight: 44, borderRadius: radius, borderWidth: 1, borderColor: colors.accent, backgroundColor: colors.white,
    paddingHorizontal: space(3), fontSize: 16, color: colors.text,
  },
  inputError: { borderColor: colors.danger, borderWidth: 2 },
  fieldError: { color: colors.danger, fontSize: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2) },
  chip: { minHeight: 36, paddingHorizontal: space(3), borderRadius: 18, borderWidth: 1, borderColor: colors.accent, justifyContent: 'center', backgroundColor: colors.white },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.primary },
  chipTextActive: { color: colors.white, fontWeight: '600' },
  banner: { borderWidth: 1, borderRadius: radius, padding: space(3), backgroundColor: colors.white },
  brand: { alignItems: 'center', gap: space(1), marginVertical: space(6) },
  hexagon: { width: 56, height: 56, borderRadius: 14, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '45deg' }] },
  hexF: { color: colors.primary, fontSize: 24, fontWeight: '300', transform: [{ rotate: '-45deg' }] },
  brandName: { fontSize: 56, letterSpacing: 6, fontWeight: '300', color: colors.primary },
  brandSub: { fontSize: 20, color: colors.accent, letterSpacing: 1 },
});
