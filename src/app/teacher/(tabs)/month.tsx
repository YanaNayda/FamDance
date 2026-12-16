// T03–T05 Мой месяц. TODO: занятия за месяц, замена, быстрое добавление ученицы.
import { ComingSoon } from '@/features/classes/coming-soon';
import { useI18n } from '@/i18n';

export default function TeacherMonth() {
  const { t } = useI18n();
  return <ComingSoon title={t('tabs.month')} />;
}
