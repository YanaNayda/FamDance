// Преподаватели: список, добавление, редактирование (имя, телефон, email, стили, фото), удаление.
// Фото выбирается из галереи (expo-image-picker). Позже: загрузка фото в Supabase Storage,
// а данные — в таблицу users (role = teacher).
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { FAM } from '@/constants/fam';
import { TEACHER_PHOTOS, type Teacher } from '@/features/admin/mock-data';
import { NotificationsButton } from '@/features/admin/notifications';
import { useAdmin } from '@/features/admin/store';
import { Avatar, Button, Field, Header, Icon, RoundButton, Screen, Sheet, s } from '@/features/admin/ui';
import { useI18n } from '@/i18n';

const EMPTY: Teacher = { id: '', name: '', phone: '', email: '', styles: '' };
const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?';

function TeacherPhoto({ teacher, size = 48 }: { teacher: Teacher; size?: number }) {
  const source = teacher.photoUri ? { uri: teacher.photoUri } : TEACHER_PHOTOS[teacher.name.trim().toLowerCase()];
  if (source) {
    return <Image source={source} style={{ width: size, height: size, borderRadius: size / 2 }} contentFit="cover" />;
  }
  return <Avatar initials={initials(teacher.name)} color={FAM.lilac} size={size} />;
}

export default function AdminTeachers() {
  const { t } = useI18n();
  const { teachers, template } = useAdmin();
  const [editing, setEditing] = useState<Teacher | null>(null);

  return (
    <Screen>
      <Header
        title={t('tabs.teachers')}
        over={t('teachers.count', { n: teachers.length })}
        right={<>
          <RoundButton icon="personAdd" onPress={() => setEditing(EMPTY)} />
          <NotificationsButton />
        </>}
      />
      <ScrollView contentContainerStyle={s.content}>
        {teachers.map((x) => {
          const classes = template.filter((c) => c.teacher === x.id).length;
          return (
            <Pressable key={x.id} onPress={() => setEditing(x)} style={({ pressed }) => [s.listItem, { paddingVertical: 12 }, pressed && { opacity: 0.7 }]}>
              <TeacherPhoto teacher={x} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: FAM.text }}>{x.name}</Text>
                <Text style={[s.sub, { fontSize: 12 }]}>{x.styles || '—'}</Text>
                <Text style={[s.sub, { fontSize: 12 }]}>{x.phone}{x.email ? ` · ${x.email}` : ''}</Text>
                <Text style={{ fontSize: 12, color: FAM.primary, fontWeight: '500' }}>{t('teachers.classes', { n: classes })}</Text>
              </View>
              <Icon name="chev" color={FAM.muted} size={18} />
            </Pressable>
          );
        })}
        <Button label={t('teachers.add')} kind="secondary" onPress={() => setEditing(EMPTY)} />
      </ScrollView>

      {editing ? <TeacherSheet initial={editing} onClose={() => setEditing(null)} /> : null}
    </Screen>
  );
}

function TeacherSheet({ initial, onClose }: { initial: Teacher; onClose: () => void }) {
  const { t } = useI18n();
  const { saveTeacher, removeTeacher } = useAdmin();
  const [form, setForm] = useState<Teacher>(initial);
  const [error, setError] = useState('');
  const isNew = !initial.id;
  const set = (k: keyof Teacher) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function pickPhoto() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (!res.canceled && res.assets[0]) setForm((f) => ({ ...f, photoUri: res.assets[0].uri }));
  }

  function save() {
    if (!form.name.trim()) return setError(t('teachers.nameRequired'));
    saveTeacher({ ...form, name: form.name.trim(), id: form.id || `t${Date.now()}` });
    onClose();
  }

  function remove() {
    const msg = t('teachers.removeConfirm', { name: initial.name });
    const doIt = () => { removeTeacher(initial.id); onClose(); };
    // На вебе Alert с кнопками не работает — используем confirm браузера
    if (Platform.OS === 'web') {
      if (window.confirm(msg)) doIt();
      return;
    }
    Alert.alert(t('teachers.remove'), msg, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('teachers.remove'), style: 'destructive', onPress: doIt },
    ]);
  }

  return (
    <Sheet visible onClose={onClose} title={isNew ? t('teachers.add') : t('teachers.edit')}>
      <Pressable onPress={pickPhoto} style={{ alignItems: 'center', gap: 6 }}>
        <TeacherPhoto teacher={form} size={84} />
        <View style={[s.row, { gap: 6 }]}>
          <Icon name="photo" size={18} />
          <Text style={{ color: FAM.primary, fontWeight: '600' }}>{t('teachers.photo')}</Text>
        </View>
      </Pressable>
      <Field label={t('teachers.name')} value={form.name} onChangeText={(v) => { setError(''); set('name')(v); }} />
      {error ? <Text style={{ color: FAM.danger, fontSize: 12 }}>{error}</Text> : null}
      <Field label={t('teachers.phone')} value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" placeholder="050-000-0000" />
      <Field label={t('teachers.email')} value={form.email} onChangeText={set('email')} keyboardType="email-address" placeholder="name@example.com" />
      <Field label={t('teachers.styles')} value={form.styles} onChangeText={set('styles')} placeholder="High Heels, Lady Dance" />
      <Button label={t('teachers.save')} onPress={save} />
      {!isNew ? <Button label={t('teachers.remove')} kind="danger" onPress={remove} /> : null}
    </Sheet>
  );
}
