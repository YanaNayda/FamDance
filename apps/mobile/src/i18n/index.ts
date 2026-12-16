import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { I18nManager } from 'react-native';
import en from './locales/en.json';
import he from './locales/he.json';
import ru from './locales/ru.json';

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'ru', label: 'Русский' },
  { code: 'he', label: 'עברית' },
] as const;
export type Lang = (typeof LANGUAGES)[number]['code'];

const supported = LANGUAGES.map((l) => l.code) as string[];
const device = getLocales()[0]?.languageCode ?? 'en';

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ru: { translation: ru }, he: { translation: he } },
  lng: supported.includes(device) ? device : 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export const isRTL = (lang: string) => lang === 'he';

/**
 * Change language. Hebrew is RTL: React Native applies the direction change
 * after an app restart (TODO: reload automatically with expo-updates).
 */
export async function setLanguage(lang: Lang) {
  await i18n.changeLanguage(lang);
  const rtl = isRTL(lang);
  if (I18nManager.isRTL !== rtl) {
    I18nManager.allowRTL(rtl);
    I18nManager.forceRTL(rtl);
  }
}

export default i18n;
