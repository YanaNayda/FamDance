# FAM dance studio app (parallel version)

> **What this folder is.** A separately built version of the FamDance app, added here so the team can compare it
> with the main app at the repo root and decide what to port. Nothing outside this folder is changed.
> What it adds: the subscription rules engine with unit tests (`packages/rules`), booking, cancelling and attendance enforced in
> the database (`supabase/migrations`), SMS-code sign-in with email + password as a backup and password reset by email,
> a sign-in screen split into Dancer / Teacher / Admin, and acceptance tests (database, 100-student load, browser).
>
> **Database: do not run these migrations on the team's hosted Supabase project.** This schema differs from
> `supabase/schema.sql` at the repo root (for example, `profiles.id` is the auth user id here, and there are
> `subscriptions` + `credit_ledger` instead of `memberships`). Everything below runs on a local Supabase in Docker.
> The two schemas need to be unified before any of this goes live.

Studio app for students, teachers and managers: weekly schedule, subscriptions, booking, attendance. English and Russian.
The spec and plan documents (business details) are kept outside this public repo.

Status: **phase 1**. Manually entered subscription → booking → attendance. Payment (Grow) comes in phase 2.

## Structure

| Path | What |
|---|---|
| `packages/rules` | Subscription and booking rules in plain TypeScript, with unit tests |
| `supabase/migrations` | Database schema, permissions (RLS) and the server functions that enforce the same rules |
| `supabase/seed.sql`, `scripts/seed-demo.mjs` | Demo data: 2 halls, 3 styles, a manager, 2 teachers, weekly classes |
| `apps/mobile` | Expo app (web, iOS, Android) |
| `tests/db` | Acceptance criteria checked against the real database, with a fake clock |
| `tests/e2e` | The whole flow in a browser (Playwright) |

## Run locally

Needs Node 20+ and Docker Desktop.

```sh
npm install
npx supabase start            # first run downloads images
npx supabase db reset         # schema + seed
node scripts/seed-demo.mjs    # demo users and classes, writes apps/mobile/.env.local
npm run web                   # opens http://localhost:8081
```

Demo numbers (no real SMS is sent, the code is always **123456**):

| Phone | Who |
|---|---|
| 050-000-0001 | Manager |
| 050-000-0002 | Teacher Anna (Heels, Bat Yam, Sun and Tue 19:00) |
| 050-000-0006 | Teacher Maria (Jazz Funk, Petah Tikva; Stretching, Bat Yam) |
| 050-000-0003 … 0005, 0007, 0008 | New students (sign up on first login) |

The sign-in screen first asks who you are: **Dancer**, **Teacher** or **Admin**. The choice only picks the screen.
The role comes from the account, so signing in through the wrong profile signs you out again with a message.

Sign-in: the SMS code is the main way. In My profile, anyone can add an email and password as a backup
("Sign in with a password too"). Locally, every email (confirmation link, password reset link) lands in
Mailpit at http://127.0.0.1:54324. Open the link from there. "Forgot your password?" is on the
"Email & password" tab of the sign-in screen.

Demo script: sign in as a student and register → in another browser window, sign in as the manager → Students → add "8 lessons" Heels / Bat Yam → as the student, book a Heels class (Schedule tab) and look at My profile → as Anna, open the class and mark attendance (possible from the day of the class).

## Tests

```sh
npm run test:rules   # rules unit tests, no Docker needed
npm run test:db      # acceptance criteria against local Supabase (must be running)
npm run test:e2e     # browser flow; RESETS the local database first
```

## Notes

- `app_clock.fake_now` exists for tests only and must stay empty in production.
- Validity starts on the first class date (at the latest 7 days after purchase) and lasts 31 calendar days, inclusive.
  Activation on day 7 is calculated, not done by a scheduled job, so it can't be missed.
- SMS provider for real codes is still to be chosen (see config `auth.sms`).
- Production needs an SMTP provider for the confirmation and reset emails (locally, Mailpit catches them).
  The email templates are in `supabase/templates/` (English and Russian).
- On the phone apps (phase 5), the email links still open the web version. Opening them in the app needs deep links.
