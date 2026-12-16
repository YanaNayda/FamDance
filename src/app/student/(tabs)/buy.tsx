// S08–S10 Покупка абонемента. TODO: прайс из constants/studio-rules (membershipPrice), пробное один раз,
// оплата на странице Grow бизнеса этого зала, абонемент создаёт webhook.
import { ComingSoon } from '@/features/classes/coming-soon';
import { useI18n } from '@/i18n';

export default function Buy() {
  const { t } = useI18n();
  return <ComingSoon title={t('tabs.buy')} />;
}
