// Текст, который выравнивается по языку приложения, а не по первому символу:
// иначе в иврите строки, начинающиеся с «High Heels» или цифры, прилипают к левому краю.
import { Text, type TextProps } from 'react-native';

import { useI18n } from '@/i18n';

export function Line({ style, ...rest }: TextProps) {
  const { isRTL } = useI18n();
  return <Text {...rest} style={[{ alignSelf: 'flex-start', writingDirection: isRTL ? 'rtl' : 'ltr' }, style]} />;
}
