# Supabase — FAM Dance Studio

Одна база на всё приложение: админка, преподаватель, ученица.

## 1. Подключить приложение

В корне проекта создать файл `.env.local` (он не попадает в git — см. .gitignore):

```
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Значения: Supabase Dashboard → Project Settings → API Keys (Project URL и **publishable** key).
Secret / service_role ключ и пароль базы в приложение **не класть**.

Клиент уже есть: `src/lib/supabase.ts` → `import { supabase } from '@/lib/supabase'`.
После правки `.env.local` перезапустить `npx expo start --clear`.

## 2. Создать таблицы

SQL Editor → вставить `supabase/schema.sql` → Run. Потом `supabase/seed.sql` (тестовые данные).
В `seed.sql` перед запуском заменить телефоны/email админов на настоящие.

## 3. Таблицы

| Таблица | Что хранит |
|---|---|
| `profiles` | Все люди. `role`: `admin` / `teacher` / `student`. `user_id` → `auth.users` |
| `businesses`, `halls`, `styles` | Бизнесы владелиц, залы (каждый к одному бизнесу), стили |
| `studio_settings` | Одна строка: правила и цены (jsonb) |
| `class_templates` | Шаблон недели |
| `class_sessions` | Конкретные занятия (замены, отмены) |
| `memberships` | Абонементы (1 стиль + 1 зал), баланс, заморозка, оплата |
| `bookings` | Записи учениц на занятия + посещаемость (`attended` / `missed`) |
| `freeze_requests` | Запросы заморозки (админ одобряет) |
| `announcements` | Сообщения ученицам |

Представления для экранов: `membership_status` (с `days_left`), `session_overview` (с `booked`), `student_overview`.

## 4. Для логина и регистрации

- Вход по спецификации — **код по SMS**: `supabase.auth.signInWithOtp({ phone: '+9725...' })`,
  потом `supabase.auth.verifyOtp({ phone, token, type: 'sms' })`.
  Нужно включить Phone provider: Authentication → Sign In / Providers → Phone, и подключить SMS-провайдера (Twilio и др.).
  Для демо на хакатоне можно добавить тестовые номера с фиксированным кодом там же (Test phone numbers), без настоящих SMS.
- Телефон — в формате E.164: `+972501234567`.
- **Профиль создаётся сам.** Триггер `on_auth_user_created`: при первом входе ищет в `profiles` строку с таким телефоном или email
  (её мог заранее завести админ — преподаватель или админ) и привязывает `user_id`. Если не нашёл — создаёт ученицу.
  Поэтому роль клиент не выбирает: её назначает админ, и сменить свою роль нельзя (RLS).
- Узнать роль после входа:
  ```ts
  const { data } = await supabase.from('profiles').select('id, role, full_name').eq('user_id', session.user.id).single();
  // data.role → 'admin' | 'teacher' | 'student' → в какую часть приложения вести
  ```
- Регистрация ученицы (после первого входа): обновить свой профиль —
  `full_name`, `email`, `birth_date`, `waiver_accepted_at: new Date().toISOString()` (чекбокс про травмы).
- Выход: `supabase.auth.signOut()`.

## 5. Права (RLS)

- **admin** — всё.
- **teacher** — видит расписание, учениц, записи; отмечает посещаемость.
- **student** — свой профиль, свои абонементы и записи, может записаться и попросить заморозку.
- Не вошедший (`anon`) — ничего.

## 6. Уведомления в Telegram-группы

Файл `supabase/telegram.sql` (уже применён). Когда админ отменяет, переносит занятие или меняет тренера
(с включённым «Сообщить в Telegram-группу зала»), или отправляет «Сообщение ученицам», база сама пишет в группу зала.

1. Бот: в Telegram @BotFather → `/newbot` → получить токен.
2. Токен — только в Vault (SQL Editor), **не в код и не в чат**:
   ```sql
   select vault.create_secret('ВСТАВЬТЕ_ТОКЕН', 'telegram_bot_token');
   ```
3. Добавить бота в группы студии. В группе написать `/start@имя_бота`.
4. Узнать ID группы: открыть в браузере `https://api.telegram.org/bot<ТОКЕН>/getUpdates` → `"chat":{"id":-100...}`.
5. Вписать ID в админке: Настройки → Залы → поле «ID Telegram-группы» (или SQL: `update halls set telegram_chat_id = '-100...' where id = 'BY';`).
