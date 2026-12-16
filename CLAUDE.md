# FAM Dance Studio — notes for contributors & AI agents

- Product spec: `docs/spec.md` (Hebrew). Design: Figma file "FAM Dance Studio — App UX/UI".
- Business rules live ONLY in `packages/rules` (pure TS, no I/O). Every rule change needs a test there. Run `npm test`.
- App: `apps/mobile` (Expo SDK 58, Expo Router, routes in `src/app`). See `apps/mobile/AGENTS.md` for Expo specifics. Install native deps with `npx expo install`.
- All UI strings go through i18next (`src/i18n/locales/{en,ru,he}.json`) — never hard-code text. Hebrew is RTL: use `marginStart/End`, not `Left/Right`.
- Colors/type only from `src/theme/tokens.ts` (mirrors Figma variables).
- DB changes = new file in `supabase/migrations/`. Balances change only through `credit_ledger` rows. Keep RLS on every table.
- Before finishing: `npm test`, `npm run typecheck`.
