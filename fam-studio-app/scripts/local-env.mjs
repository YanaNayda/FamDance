// Reads the local Supabase URL and keys from `supabase status`.
import { execSync } from 'node:child_process';

export function localSupabaseEnv() {
  const raw = execSync('npx supabase status -o env', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const env = {};
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)="?([^"]*)"?$/);
    if (m) env[m[1]] = m[2];
  }
  const url = env.API_URL;
  const anonKey = env.ANON_KEY ?? env.PUBLISHABLE_KEY;
  const serviceKey = env.SERVICE_ROLE_KEY ?? env.SECRET_KEY;
  if (!url || !anonKey || !serviceKey) {
    throw new Error(`Could not read local Supabase keys. Is it running? (supabase start)\n${raw}`);
  }
  return { url, anonKey, serviceKey };
}
