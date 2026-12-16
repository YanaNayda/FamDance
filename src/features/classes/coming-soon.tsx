import { Text, View } from 'react-native';

import { Card, Header, s, Screen } from '@/features/admin/ui';
import { useI18n } from '@/i18n';

export function ComingSoon({ title }: { title: string }) {
  const { t } = useI18n();
  return (
    <Screen>
      <Header title={title} />
      <View style={s.content}>
        <Card><Text style={s.sub}>{t('common.comingSoon')}</Text></Card>
      </View>
    </Screen>
  );
}
