// Даты и время на языке приложения
import { useI18n } from '@/i18n';

const LOCALE = { en: 'en-GB', ru: 'ru-RU', he: 'he-IL' } as const;

export function useFormat() {
  const { lang } = useI18n();
  const locale = LOCALE[lang];
  const time = (d: Date) => d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: false });
  return {
    time,
    date: (d: Date) => d.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }),
    dayTime: (d: Date) => `${d.toLocaleDateString(locale, { weekday: 'short' })} ${time(d)}`,
    month: (d: Date) => d.toLocaleDateString(locale, { month: 'long', year: 'numeric' }),
    weekday: (d: Date) => d.toLocaleDateString(locale, { weekday: lang === 'he' ? 'narrow' : 'short' }),
    dayHeader: (d: Date) => d.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }),
  };
}

export const daysUntil = (d: Date, now: Date) => Math.max(0, Math.ceil((d.getTime() - now.getTime()) / 86_400_000));
