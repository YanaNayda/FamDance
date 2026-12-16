import i18n from '../i18n';

const locale = () => (i18n.language === 'he' ? 'he-IL' : i18n.language === 'ru' ? 'ru-RU' : 'en-GB');

export const fmtTime = (d: Date) => d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit', hour12: false });
export const fmtDate = (d: Date) => d.toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' });
export const fmtDayTime = (d: Date) => `${d.toLocaleDateString(locale(), { weekday: 'short' })} ${fmtTime(d)}`;
export const daysUntil = (d: Date, now = new Date()) => Math.max(0, Math.ceil((d.getTime() - now.getTime()) / 86_400_000));
export const fmtDayHeader = (d: Date) => d.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });
