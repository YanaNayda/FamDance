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

## 2. Создать таблицы (уже сделано в проекте FamDance)

SQL Editor → запустить по порядку:
1. `migrations/20261216000001_core_schema.sql` — основная схема (dorav32): залы, стили, расписание, абонементы,
   журнал баланса `credit_ledger`, записи, бонус, функции `book_session`, `cancel_booking`, `mark_attendance`, `cancel_session`.
2. `migrations/20261216000002_auth_validation.sql` — проверка анкеты при регистрации.
3. `migrations/20261216000003_admin_extensions.sql` — админка и Telegram: настройки, заявки на заморозку,
   сообщения ученицам, `admin_add_subscription`, `admin_set_balance`, `admin_freeze`, триггеры Telegram.
4. `seed.sql` — бизнесы, залы, стили, цены.
5. `demo-people.sql`, `demo-students-more.sql` — демо: 4 преподавателя, 48 учениц, расписание, записи.

## 3. Как устроено

- Баланс абонемента = сумма строк `credit_ledger` (покупка +8, запись −1, отмена заранее +1…). Меняем только через функции.
- Срок абонемента считает view `subscription_status_v` (31 день с первого занятия, не позже 7 дней после покупки).
- Расписание для всех — view `schedule_v` (с числом записанных), преподаватели — `teachers_v`.

## 4. Вход и регистрация (экраны: src/app/login.tsx, onboarding.tsx)

- Роль — только `profiles.role` (student / teacher / admin). Новый пользователь Auth → триггер создаёт профиль.
- Ученица: регистрация по email + пароль (или SMS, когда подключат SMS-провайдера) → анкета → заявление.
- Преподаватель: админ добавляет её в «Преподаватели» (= `staff_invites` по телефону/email). Когда она
  регистрируется с этим телефоном или email — получает роль teacher.
- Админ: создать пользователя в Authentication → Users, затем
  `update profiles set role = 'admin', first_name = 'Имя' where email = '...';`
- Для хакатона: Authentication → Sign In / Providers → Email → выключить «Confirm email».

## 5. Права (RLS)

Ученица видит только свои абонементы и записи, админ — всё; запись/отмена/посещаемость — через функции,
которые сами проверяют правила и роль. Ключ `anon` без входа не видит ничего.

## 6. Уведомления в Telegram-группы

Часть `migrations/…0003_admin_extensions.sql` (уже применён). Когда админ отменяет, переносит занятие или меняет тренера
(с включённым «Сообщить в Telegram-группу зала»), или отправляет «Сообщение ученицам», база сама пишет в группу зала.

1. Бот: в Telegram @BotFather → `/newbot` → получить токен.
2. Токен — только в Vault (SQL Editor), **не в код и не в чат**:
   ```sql
   select vault.create_secret('ВСТАВЬТЕ_ТОКЕН', 'telegram_bot_token');
   ```
3. Добавить бота в группы студии. В группе написать `/start@имя_бота`.
4. Узнать ID группы: открыть в браузере `https://api.telegram.org/bot<ТОКЕН>/getUpdates` → `"chat":{"id":-100...}`.
5. Вписать ID в админке: Настройки → Залы → поле «ID Telegram-группы» (или SQL: `update halls set telegram_chat_id = '-100...' where name = 'Bat Yam';`).
6. Общая группа студии (новые ученицы и залы без своей группы): `update studio_settings set telegram_chat_id = '-100...';`
