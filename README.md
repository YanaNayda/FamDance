# FAM Dance Studio app

Student, teacher and admin app for FAM dance studio (Bat Yam · Petah Tikva).
One codebase for **Android and iOS** (and web for quick demos).

- Spec (Hebrew): [`docs/spec.md`](docs/spec.md)
- Design: Figma "FAM Dance Studio — App UX/UI" (screen IDs like `S05 Home` are referenced in code comments)

## Stack

| Part | Tech |
|---|---|
| App | Expo SDK 58 · React Native · TypeScript · Expo Router |
| Backend | Supabase (Postgres, SMS login, row-level security, Edge Functions, cron) |
| Business rules | `packages/rules` — pure TypeScript, unit-tested with Vitest, shared by app and server |
| Languages | i18next — English, Russian, Hebrew (RTL) |
| Builds | EAS (`apps/mobile/eas.json`) |

## Layout

```
apps/mobile/          Expo app
  src/app/            screens (file = route)
    auth/             S01–S04 login, code, profile, rules
    student/          S05 home, S06 schedule, S07 class, S08 buy, S11 profile
    teacher/          T01 today, T02 mark attendance, T04 month
    admin/            A01 overview, A02 schedule, A04 students
  src/components/     UI kit (Screen, Card, Button, Chip…)
  src/theme/tokens.ts colors & type from Figma variables
  src/i18n/           en / ru / he strings
  src/lib/            supabase client, auth, formatting
  src/data/mock.ts    demo data used until the backend is wired up
packages/rules/       membership & booking rules + tests
supabase/             migrations (schema + RLS), seed, config, functions plan
docs/spec.md          product spec
```

## Getting started

Requires Node 20+.

```bash
npm install
```

Run the rules tests:

```bash
npm test
```

Start the app (scan the QR code with **Expo Go** on an Android phone, or press `a` for an Android emulator):

```bash
npm run mobile
```

Without a `.env` the app runs in **dev mode**: mock data and "Dev login" buttons for Student / Teacher / Admin.

### Connect Supabase (phase 0)

1. Create a project at supabase.com, or run locally with the Supabase CLI: `supabase start`.
2. Apply `supabase/migrations/*` and `supabase/seed.sql` (`supabase db reset` locally).
3. Copy `apps/mobile/.env.example` to `apps/mobile/.env` and fill in the URL and anon key.
4. Enable Phone auth with an SMS provider. In development use the test numbers in `supabase/config.toml` (code `123456`).

### Android build

```bash
cd apps/mobile
npx eas-cli@latest build --profile preview --platform android   # installable APK
```

## Status

| Area | State |
|---|---|
| Rules engine (booking, cancel, activation, expiry, bonus, freeze, studio cancel, pricing) | ✅ implemented + 21 tests |
| DB schema + RLS | ✅ initial migration |
| Login / onboarding screens | 🟡 UI done, profile save TODO |
| Student home, schedule, class details | 🟡 UI on mock data |
| Teacher attendance | 🟡 UI on mock data |
| Buy / payments (Grow), admin panel, reports, import | ⬜ placeholders — see TODO lists on each screen |

Next up (spec phase 1): `book_session`, `cancel_booking`, `mark_attendance`, `get_my_status` server functions, then replace `src/data/mock.ts` with real queries.
