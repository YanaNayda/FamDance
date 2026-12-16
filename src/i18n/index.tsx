// Язык приложения: по умолчанию — язык телефона, но можно выбрать вручную.
// Выбор сохраняется на устройстве (AsyncStorage) и действует для всех ролей.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { LANGS, RTL_LANGS, translations, type Lang, type TKey } from './translations';

export type LangChoice = Lang | 'system';
export type Localized = Record<Lang, string>;

const STORAGE_KEY = 'fam.lang';

function phoneLang(): Lang {
  const code = getLocales()[0]?.languageCode ?? 'en';
  // старый код иврита на некоторых Android — 'iw'
  const norm = code === 'iw' ? 'he' : code;
  return (LANGS as readonly string[]).includes(norm) ? (norm as Lang) : 'en';
}

type Ctx = {
  lang: Lang;
  choice: LangChoice;
  isRTL: boolean;
  setChoice: (c: LangChoice) => void;
  t: (key: TKey, vars?: Record<string, string | number>) => string;
  pick: (l: Localized) => string;
};

const I18nContext = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [choice, setChoiceState] = useState<LangChoice>('system');
  const [ready, setReady] = useState(false);

  // Читаем сохранённый выбор только на устройстве (в эффекте), не при серверной отрисовке веба.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((v) => {
        if (v === 'system' || (LANGS as readonly string[]).includes(v ?? '')) setChoiceState(v as LangChoice);
      })
      .finally(() => setReady(true));
  }, []);

  const setChoice = useCallback((c: LangChoice) => {
    setChoiceState(c);
    AsyncStorage.setItem(STORAGE_KEY, c).catch(() => {});
  }, []);

  const lang: Lang = choice === 'system' ? (ready ? phoneLang() : 'en') : choice;

  const value = useMemo<Ctx>(() => {
    const t: Ctx['t'] = (key, vars) => {
      let s = translations[key]?.[lang] ?? translations[key]?.en ?? key;
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
      return s;
    };
    return { lang, choice, isRTL: RTL_LANGS.includes(lang), setChoice, t, pick: (l) => l[lang] ?? l.en };
  }, [lang, choice, setChoice]);

  if (!ready) return null; // пару миллисекунд, пока читаем выбор языка
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
