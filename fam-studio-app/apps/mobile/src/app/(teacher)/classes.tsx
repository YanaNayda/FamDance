import { BackupSignIn } from '@/components/BackupSignIn';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SessionList } from '@/components/SessionList';
import { Button, LanguageSwitch, Loading, Muted, Screen, Title } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { loadSchedule, type ScheduleItem } from '@/lib/schedule';

export default function TeacherClasses() {
  const { t } = useTranslation();
  const { profile, signOut } = useAuth();
  const [items, setItems] = useState<ScheduleItem[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      // Yesterday too, so attendance can still be marked after a late class.
      loadSchedule(-1, 14, { teacherId: profile!.id }).then(setItems).catch(() => setItems([]));
    }, [profile]),
  );

  return (
    <Screen>
      <Title>{t('teacher.title')}</Title>
      {!items ? <Loading /> : items.length === 0 ? <Muted>{t('common.none')}</Muted> : <SessionList items={items} />}
      <BackupSignIn />
      <LanguageSwitch />
      <Button label={t('common.signOut')} variant="ghost" onPress={signOut} testID="sign-out" />
    </Screen>
  );
}
