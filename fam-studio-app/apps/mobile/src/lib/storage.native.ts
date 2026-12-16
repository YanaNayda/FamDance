// On iOS/Android, expo-sqlite provides a persistent localStorage (per the Expo Supabase guide).
import 'expo-sqlite/localStorage/install';

export const authStorage = globalThis.localStorage;
