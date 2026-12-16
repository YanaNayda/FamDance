// Переключатель языка: «Как в телефоне» / English / Русский / עברית. Выбор сохраняется.
import { View } from 'react-native';

import { useI18n, type LangChoice } from '@/i18n';
import { LANG_LABEL, LANGS } from '@/i18n/translations';

import { Chip } from './ui';

export function LanguageSwitcher() {
  const { choice, setChoice, t } = useI18n();
  const options: { key: LangChoice; label: string }[] = [
    { key: 'system', label: t('lang.system') },
    ...LANGS.map((l) => ({ key: l as LangChoice, label: LANG_LABEL[l] })),
  ];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => (
        <Chip key={o.key} label={o.label} active={choice === o.key} onPress={() => setChoice(o.key)} />
      ))}
    </View>
  );
}
