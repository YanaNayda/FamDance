// Временный экран выбора роли для хакатона — заменится экраном входа (SMS/WhatsApp-код).
import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FAM } from '@/constants/fam';

const ROLES = [
  { href: '/admin', label: 'Администратор', ready: true },
  { href: '/teacher', label: 'Преподаватель', ready: false },
  { href: '/student', label: 'Ученица', ready: false },
] as const;

export default function RolePicker() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: FAM.bg, padding: 24, justifyContent: 'center', gap: 12 }}>
      <Text style={{ fontSize: 32, fontWeight: '700', color: FAM.primary, textAlign: 'center' }}>FAM Dance</Text>
      <Text style={{ fontSize: 14, color: FAM.muted, textAlign: 'center', marginBottom: 16 }}>Войти как</Text>
      {ROLES.map((r) =>
        r.ready ? (
          <Link key={r.href} href={r.href} asChild>
            <Pressable style={{ backgroundColor: FAM.primary, borderRadius: 14, paddingVertical: 15, alignItems: 'center' }}>
              <Text style={{ color: FAM.white, fontSize: 16, fontWeight: '600' }}>{r.label}</Text>
            </Pressable>
          </Link>
        ) : (
          <View key={r.href} style={{ borderRadius: 14, paddingVertical: 15, alignItems: 'center', borderWidth: 1, borderColor: FAM.line }}>
            <Text style={{ color: FAM.muted, fontSize: 16, fontWeight: '600' }}>{r.label} · скоро</Text>
          </View>
        ),
      )}
    </SafeAreaView>
  );
}
