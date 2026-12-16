# Edge Functions

Planned (spec §4 "Server actions"). Each one imports the same rules from `packages/rules`.

| Function | Phase | What it does |
|---|---|---|
| `book_session` | 1 | Check `canBook`, activate membership on first booking, write `-1` to `credit_ledger` |
| `cancel_booking` | 1 | `cancellationOutcome` → refund on time, or keep as late cancel |
| `get_my_status` | 1 | Balances, validity, attendance journal |
| `mark_attendance` / `set_substitute` | 1 | Teacher actions |
| `cron-*` | 1 | Generate sessions a month ahead, auto-activate on day 7, expire, close sessions + bonus |
| `quote_plan` / `create_payment` / `grow_webhook` | 2 | Grow payments (idempotent on `grow_transaction_id`) |
| `cancel_session` / `move_session` / `adjust_credits` / `freeze_subscription` | 3 | Admin exceptions, with `audit_log` |
| `import_students` / `reports_*` | 4 | AppEvent import and reports |
