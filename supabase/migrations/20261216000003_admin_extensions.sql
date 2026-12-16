-- FAM: дополнения для админки и Telegram поверх основной схемы (0001 core, 0002 auth — код dorav32).
-- Запускать ПОСЛЕ 0001 и 0002. Основные правила (запись, отмена, баланс, бонус) не трогаем — они в 0001.
--
-- Что добавляется:
--  • языки: иврит;  • залы: названия на ru/he, цвет, Telegram-группа;  • настройки студии;
--  • преподаватели: фото, стили, приглашение по email;  • абонементы: способ оплаты, заморозка;
--  • заявки на заморозку;  • сообщения ученицам;  • функции админа (абонемент, баланс, заморозка);
--  • уведомления в Telegram об отмене/переносе/замене и о сообщениях.

create extension if not exists pg_net with schema extensions;

-- ============================================================== столбцы
alter table public.profiles drop constraint if exists profiles_language_check;
alter table public.profiles add constraint profiles_language_check check (language in ('en', 'ru', 'he'));
alter table public.profiles add column if not exists photo_url text;
alter table public.profiles add column if not exists teacher_styles text not null default '';

alter table public.staff_invites add column if not exists email text;
alter table public.staff_invites add column if not exists teacher_styles text not null default '';
alter table public.staff_invites add column if not exists photo_url text;

alter table public.halls add column if not exists name_ru text;
alter table public.halls add column if not exists name_he text;
alter table public.halls add column if not exists color text not null default '#A8A2BB';
alter table public.halls add column if not exists telegram_chat_id text;

alter table public.subscriptions add column if not exists payment_method text;
alter table public.subscriptions add column if not exists frozen_days int not null default 0;

-- «Перенос» занятия и переключатель «сообщить в Telegram»
alter type public.session_status add value if not exists 'moved';
alter table public.class_sessions add column if not exists notify_students boolean not null default false;

-- ============================================================== настройки студии (одна строка)
create table if not exists public.studio_settings (
  id int primary key default 1 check (id = 1),
  studio_name text not null default 'FAM Dance Studio',
  rules jsonb not null default '{}',
  prices jsonb not null default '{}',
  telegram_chat_id text, -- общая группа студии (если у зала нет своей)
  updated_at timestamptz not null default now()
);
insert into public.studio_settings (id) values (1) on conflict (id) do nothing;

-- ============================================================== заявки на заморозку
create table if not exists public.freeze_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  subscription_id uuid references public.subscriptions (id) on delete cascade,
  days int not null check (days between 1 and 60),
  reason text not null check (reason in ('medical', 'flight')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now()
);

-- ============================================================== сообщения ученицам
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  audience text not null default 'all', -- 'all' или id зала
  body text not null,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

-- ============================================================== новые пользователи
-- Как в 0001, но приглашение ищем и по телефону, и по email; преподавателю сразу переносим стили и фото.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_inv public.staff_invites;
begin
  select * into v_inv from public.staff_invites
   where (new.phone is not null and new.phone <> '' and phone = new.phone)
      or (new.email is not null and lower(email) = lower(new.email))
   limit 1;
  insert into public.profiles (id, phone, email, role, first_name, last_name, teacher_styles, photo_url)
  values (new.id, nullif(new.phone, ''), new.email, coalesce(v_inv.role, 'student'),
          v_inv.first_name, v_inv.last_name, coalesce(v_inv.teacher_styles, ''), v_inv.photo_url);
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ============================================================== функции админа
-- Абонемент с ценой из приложения (там считается скидка на второй стиль) и способом оплаты.
create or replace function public.admin_add_subscription(
  p_student_id uuid, p_style_id uuid, p_hall_id uuid, p_lessons int, p_price numeric, p_method text, p_note text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if not public.is_admin() then raise exception 'ADMIN:forbidden'; end if;
  if not exists (select 1 from public.profiles where id = p_student_id and role = 'student') then
    raise exception 'ADMIN:student_not_found';
  end if;
  insert into public.subscriptions (student_id, style_id, hall_id, lessons, price_paid, payment_method, source, note, created_by)
  values (p_student_id, p_style_id, p_hall_id, p_lessons, p_price, p_method, 'manual', p_note, auth.uid())
  returning id into v_id;
  insert into public.credit_ledger (subscription_id, student_id, delta, kind, reason, created_by)
  values (v_id, p_student_id, p_lessons, 'purchase', coalesce(p_note, 'manual entry'), auth.uid());
  insert into public.audit_log (actor, action, entity_id, details)
  values (auth.uid(), 'admin_add_subscription', v_id,
          jsonb_build_object('student', p_student_id, 'lessons', p_lessons, 'price', p_price, 'method', p_method));
  return v_id;
end $$;

-- Ручная правка баланса: записываем разницу в журнал (баланс = сумма журнала)
create or replace function public.admin_set_balance(p_subscription_id uuid, p_balance int, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_sub public.subscriptions;
  v_delta int;
begin
  if not public.is_admin() then raise exception 'ADMIN:forbidden'; end if;
  select * into v_sub from public.subscriptions where id = p_subscription_id;
  if not found then raise exception 'ADMIN:subscription_not_found'; end if;
  v_delta := greatest(p_balance, 0) - public.sub_balance(p_subscription_id);
  if v_delta = 0 then return; end if;
  insert into public.credit_ledger (subscription_id, student_id, delta, kind, reason, created_by)
  values (p_subscription_id, v_sub.student_id, v_delta, 'manual', coalesce(p_reason, 'admin correction'), auth.uid());
  insert into public.audit_log (actor, action, entity_id, details)
  values (auth.uid(), 'admin_set_balance', p_subscription_id, jsonb_build_object('delta', v_delta));
end $$;

-- Заморозка: срок абонемента продлевается на p_days (повторная заморозка заменяет прошлую)
create or replace function public.admin_freeze(p_subscription_id uuid, p_days int, p_request_id uuid default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'ADMIN:forbidden'; end if;
  update public.subscriptions
     set extension_days = extension_days - frozen_days + greatest(p_days, 0),
         frozen_days = greatest(p_days, 0)
   where id = p_subscription_id;
  if p_request_id is not null then
    update public.freeze_requests set status = 'approved' where id = p_request_id;
  end if;
  insert into public.audit_log (actor, action, entity_id, details)
  values (auth.uid(), 'admin_freeze', p_subscription_id, jsonb_build_object('days', p_days));
end $$;

-- ============================================================== права (RLS)
alter table public.studio_settings enable row level security;
alter table public.freeze_requests enable row level security;
alter table public.announcements enable row level security;

drop policy if exists studio_settings_read on public.studio_settings;
create policy studio_settings_read on public.studio_settings for select to authenticated using (true);
drop policy if exists studio_settings_admin on public.studio_settings;
create policy studio_settings_admin on public.studio_settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Ученица видит и создаёт свои заявки; админ — всё
drop policy if exists freeze_requests_own on public.freeze_requests;
create policy freeze_requests_own on public.freeze_requests for select to authenticated
  using (student_id = auth.uid() or public.is_admin());
drop policy if exists freeze_requests_create on public.freeze_requests;
create policy freeze_requests_create on public.freeze_requests for insert to authenticated
  with check (student_id = auth.uid() and status = 'pending');
drop policy if exists freeze_requests_admin on public.freeze_requests;
create policy freeze_requests_admin on public.freeze_requests for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists announcements_read on public.announcements;
create policy announcements_read on public.announcements for select to authenticated using (true);
drop policy if exists announcements_admin on public.announcements;
create policy announcements_admin on public.announcements for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Админ меняет профили (ветеран, имя, роль преподавателя). Свой профиль ученица меняет только через функции.
drop policy if exists profiles_admin_write on public.profiles;
create policy profiles_admin_write on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Преподаватель видит список учениц своего занятия (имена) — через session_roster() из 0001.
-- Расписание и список преподавателей видят все вошедшие — через schedule_v / teachers_v из 0001.

revoke all on public.studio_settings, public.freeze_requests, public.announcements from anon;

-- Фото преподавателей: публичное хранилище, загружает только админ
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
drop policy if exists avatars_admin_write on storage.objects;
create policy avatars_admin_write on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and public.is_admin()) with check (bucket_id = 'avatars' and public.is_admin());

-- ============================================================== Telegram
-- Токен бота — в Supabase Vault (секрет telegram_bot_token), в приложении и в коде его нет.
create or replace function public.telegram_send(chat text, msg text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  token text;
begin
  if chat is null or chat = '' then return; end if;
  select decrypted_secret into token from vault.decrypted_secrets where name = 'telegram_bot_token' limit 1;
  if token is null then
    raise warning 'telegram_bot_token не найден в Vault — сообщение не отправлено';
    return;
  end if;
  perform net.http_post(
    url := 'https://api.telegram.org/bot' || token || '/sendMessage',
    body := jsonb_build_object('chat_id', chat, 'text', msg, 'parse_mode', 'HTML'),
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
end $$;
revoke all on function public.telegram_send(text, text) from public, anon, authenticated;

-- Группа зала, а если её нет — общая группа студии
create or replace function public.telegram_chat_for_hall(p_hall uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(h.telegram_chat_id, ''), (select nullif(telegram_chat_id, '') from public.studio_settings where id = 1))
  from public.halls h where h.id = p_hall
$$;

create or replace function public.person_name(p_id uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(concat_ws(' ', first_name, last_name), ''), '—') from public.profiles where id = p_id
$$;

-- Отмена / перенос / замена преподавателя → сообщение в группу зала (если админ включил «сообщить»)
create or replace function public.on_session_changed() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_hall text;
  v_style text;
  v_local timestamp := new.starts_at at time zone 'Asia/Jerusalem';
  cls text;
  msg text;
  days text[] := array['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
begin
  if not new.notify_students then return new; end if;

  select coalesce(name_ru, name) into v_hall from public.halls where id = new.hall_id;
  select name into v_style from public.styles where id = new.style_id;
  cls := '<b>' || coalesce(v_style, '') || '</b> · ' || coalesce(v_hall, '') || E'\n'
      || days[extract(dow from v_local)::int + 1] || ' ' || to_char(v_local, 'DD.MM') || ' · ' || to_char(v_local, 'HH24:MI');

  if new.status::text = 'cancelled' and old.status::text is distinct from 'cancelled' then
    msg := '❌ <b>Занятие отменено</b>' || E'\n' || cls || E'\n\n' || 'Занятие вернётся на баланс абонемента, срок продлится на 7 дней.';
  elsif new.status::text = 'moved' and old.status::text is distinct from 'moved' then
    msg := '🔁 <b>Занятие переносится</b>' || E'\n' || cls || E'\n\n' || 'Новое время сообщим отдельно.';
  elsif new.substitute_teacher_id is distinct from old.substitute_teacher_id and new.substitute_teacher_id is not null then
    msg := '👩‍🏫 <b>Замена преподавателя</b>' || E'\n' || cls || E'\n\n'
        || 'Ведёт: <b>' || public.person_name(new.substitute_teacher_id) || '</b>'
        || case when new.teacher_id is not null then ' (вместо ' || public.person_name(new.teacher_id) || ')' else '' end;
  end if;

  if msg is not null then
    perform public.telegram_send(public.telegram_chat_for_hall(new.hall_id), msg);
  end if;
  return new;
end $$;

drop trigger if exists session_changed_telegram on public.class_sessions;
create trigger session_changed_telegram after update on public.class_sessions
  for each row execute function public.on_session_changed();

create or replace function public.on_announcement() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  chat text;
begin
  for chat in
    select distinct public.telegram_chat_for_hall(h.id) from public.halls h
    where new.audience = 'all' or h.id::text = new.audience
  loop
    perform public.telegram_send(chat, '📣 ' || new.body);
  end loop;
  return new;
end $$;

drop trigger if exists announcement_telegram on public.announcements;
create trigger announcement_telegram after insert on public.announcements
  for each row execute function public.on_announcement();

revoke execute on function public.on_session_changed() from public, anon, authenticated;
revoke execute on function public.on_announcement() from public, anon, authenticated;
revoke execute on function public.telegram_chat_for_hall(uuid) from public, anon, authenticated;

-- Новая ученица заполнила анкету → сообщение в общую группу студии
create or replace function public.on_student_registered() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role = 'student' and old.waiver_accepted_at is null and new.waiver_accepted_at is not null then
    perform public.telegram_send(
      (select nullif(telegram_chat_id, '') from public.studio_settings where id = 1),
      '🎉 <b>Новая ученица</b>' || E'\n' || coalesce(new.first_name, '') || ' ' || coalesce(new.last_name, '')
      || coalesce(E'\n' || new.phone, '') || coalesce(E'\n' || new.email, ''));
  end if;
  return new;
end $$;

drop trigger if exists student_registered_telegram on public.profiles;
create trigger student_registered_telegram after update of waiver_accepted_at on public.profiles
  for each row execute function public.on_student_registered();
revoke execute on function public.on_student_registered() from public, anon, authenticated;
