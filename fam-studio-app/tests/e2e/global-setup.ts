import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// Fresh local database + demo data, then a web build that points at it.
export default function globalSetup() {
  const root = resolve(__dirname, '../..');
  const run = (cmd: string, cwd = root) => execSync(cmd, { cwd, stdio: 'inherit' });
  run('npx supabase db reset');
  run('node scripts/seed-demo.mjs');
  if (!process.env.SKIP_WEB_EXPORT || !existsSync(resolve(root, 'apps/mobile/dist/index.html'))) {
    run('npx expo export -p web', resolve(root, 'apps/mobile'));
  }
}
