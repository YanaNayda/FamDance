// Один общий клиент Supabase на всё приложение (админ, преподаватель, ученица).
// Ключи берутся из .env.local (EXPO_PUBLIC_… попадают в приложение). Publishable-ключ можно держать в приложении:
// защищает данные не он, а правила RLS в базе (supabase/schema.sql).
// Secret/service_role ключ и пароль базы в приложение НЕ кладём никогда.
//
// Сессию храним в AsyncStorage: работает и на телефоне, и в браузере (expo start --web).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Веб-версию Expo сначала рендерит на сервере (Node.js), где нет window и хранилища браузера.
// Там сессию не читаем и не сохраняем — иначе сервер Expo падает с "window is not defined".
const isServer = Platform.OS === 'web' && typeof window === 'undefined';

// Если ключей нет — supabase = null, и админка работает на тестовых данных (демо-режим).
export const supabase = url && key
  ? createClient(url, key, {
      auth: {
        storage: isServer ? undefined : AsyncStorage,
        autoRefreshToken: !isServer,
        persistSession: !isServer,
        detectSessionInUrl: false,
      },
    })
  : null;

// На телефоне обновляем токен только когда приложение открыто (рекомендация Expo)
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

// Для экранов входа/ученицы/преподавателя: они открываются только когда Supabase подключён
// (без ключей приложение показывает демо-выбор роли), поэтому здесь клиент точно есть.
export const supabaseRequired = supabase as NonNullable<typeof supabase>;
