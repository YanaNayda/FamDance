import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import { Button, Card, Screen, Text } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { colors, space } from '../../theme/tokens';

/** Figma S04 Rules & health declaration — must be accepted once (spec §2). */
export default function Rules() {
  const { t } = useTranslation();
  const { acceptRules } = useAuth();
  const [checked, setChecked] = useState(false);

  return (
    <Screen title={t('auth.rulesTitle')}>
      <Card>
        {/* TODO: load the real rules text (per language) from the backend. */}
        <Text>• Cancel up to 24 hours before class to get the lesson back.</Text>
        <Text>• Registration closes 2 hours before class.</Text>
        <Text>• A membership is valid for 31 days from the first class.</Text>
        <Text>• 8 classes in a row in one style → the 9th is free.</Text>
      </Card>
      <Pressable onPress={() => setChecked((c) => !c)} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
        <Ionicons name={checked ? 'checkbox' : 'square-outline'} size={24} color={colors.primary} />
        <View style={{ flex: 1 }}>
          <Text>{t('auth.rulesAccept')}</Text>
        </View>
      </Pressable>
      <Button
        title={t('common.continue')}
        disabled={!checked}
        onPress={async () => {
          await acceptRules();
          router.replace('/');
        }}
      />
    </Screen>
  );
}
