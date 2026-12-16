import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { LANGUAGES, setLanguage } from '../i18n';
import { colors, radius, space } from '../theme/tokens';
import { Text } from './ui';

export function LanguagePicker() {
  const { i18n } = useTranslation();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.md, padding: 4 }}>
      {LANGUAGES.map((l) => {
        const active = i18n.language === l.code;
        return (
          <Pressable
            key={l.code}
            onPress={() => setLanguage(l.code)}
            style={{ flex: 1, paddingVertical: space.sm, borderRadius: radius.sm, alignItems: 'center', backgroundColor: active ? colors.primary : 'transparent' }}
          >
            <Text variant="headline" color={active ? colors.surface : colors.text}>{l.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
