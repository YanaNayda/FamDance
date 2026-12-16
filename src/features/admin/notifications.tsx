// Колокольчик + список уведомлений. Сюда попадает всё, что админ отправил ученицам
// (push об отмене/переносе/замене, SMS, решения по заморозке).
// Настоящие push на телефоны учениц — через expo-notifications + сервер (Supabase), следующий шаг.
import { useState } from 'react';
import { Text, View } from 'react-native';

import { FAM } from '@/constants/fam';
import { useI18n } from '@/i18n';

import { useAdmin } from './store';
import { Icon, RoundButton, Sheet, s } from './ui';

export function NotificationsButton() {
  const { t } = useI18n();
  const { notifications, unread, markAllRead } = useAdmin();
  const [open, setOpen] = useState(false);

  const close = () => {
    setOpen(false);
    markAllRead();
  };

  return (
    <>
      <RoundButton icon="bell" badge={unread} onPress={() => setOpen(true)} />
      <Sheet visible={open} onClose={close} title={t('notif.title')}>
        {notifications.length === 0 ? (
          <Text style={[s.sub, { textAlign: 'center', paddingVertical: 24 }]}>{t('notif.empty')}</Text>
        ) : (
          notifications.map((n) => (
            <View key={n.id} style={[s.listItem, { backgroundColor: n.read ? FAM.bg : FAM.brand }]}>
              <Icon name="send" color={FAM.primary} size={18} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontSize: 14, color: FAM.text }}>{t(n.key, n.vars)}</Text>
                <Text style={[s.sub, { fontSize: 11 }]}>{timeAgo(n.at, t('notif.justNow'))}</Text>
              </View>
            </View>
          ))
        )}
      </Sheet>
    </>
  );
}

function timeAgo(at: number, justNow: string) {
  const min = Math.floor((Date.now() - at) / 60000);
  if (min < 1) return justNow;
  const d = new Date(at);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
