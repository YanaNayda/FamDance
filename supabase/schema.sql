-- FAM Dance Studio — схема базы данных Supabase.
-- Как применить: Supabase Dashboard → SQL Editor → New query → вставить весь файл → Run.
-- Файл можно запускать повторно (всё через "if not exists" / "or replace").
--
-- Главный принцип: доступ решает база (RLS), а не экран приложения.
-- Роль человека хранится в profiles.role: 'admin' | 'teacher' | 'student'.

create extension if not exists pgcrypto;

-- ───────────────────────── Справочники ─────────────────────────

-- Бизнесы: у двух владелиц свой עוסק מורשה. Каждый зал привязан к одному бизнесу (отдельный счёт Grow).
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null
);

create table if not exists public.halls (
  id text primary key,                       -- короткий код, напр. 'BY', 'PT'
  name_en text not null,
  name_ru text not null,
  name_he text not null,
  business_id uuid references public.businesses(id) on delete set null,
  color text not null default '#A8A2BB'
);

create table if not exists public.styles (
  name text primary key                      -- 'High Heels', 'Lady Dance', ...
);

-- Настройки студии: одна строка (id = 1). Правила и цены — jsonb, их меняет админ в «Настройках».
create table if not exists public.studio_settings (
  id int primary key default 1 check (id = 1),
  studio_name text not null default 'FAM Dance Studio',
  rules jsonb not null default '{}'::jsonb,
  prices jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ───────────────────────── Люди ─────────────────────────

-- Все люди: админы, преподаватели, ученицы.
-- user_id — связь с аккаунтом Supabase Auth. У преподавателя или ученицы, которых админ завёл заранее,
-- user_id пустой; он заполняется сам, когда человек входит впервые (триггер ниже, по телефону или email).
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  role text not null default 'student' check (role in ('admin', 'teacher', 'student')),
  full_name text not null default '',
  phone text unique,                         -- формат E.164: +972501234567 (вход по SMS-коду)
  email text unique,
  birth_date date,                           -- из регистрации ученицы
  photo_url text,
  styles text,                               -- для преподавателя: 'High Heels, Lady Dance'
  home_hall_id text references public.halls(id) on delete set null,
  veteran boolean not null default false,    -- старый прайс; отмечает админ вручную
  used_trial boolean not null default false, -- пробное — один раз на ученицу
  waiver_accepted_at timestamptz,            -- чекбокс «травмы — моя ответственность» при регистрации
  created_at timestamptz not null default now()
);

-- ───────────────────────── Расписание ─────────────────────────

-- Шаблон недели: обычное расписание, повторяется каждую неделю.
create table if not exists public.class_templates (
  id uuid primary key default gen_random_uuid(),
  day text not null check (day in ('sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat')),
  start_time time not null,
  style text not null references public.styles(name) on update cascade,
  hall_id text not null references public.halls(id) on delete cascade,
  teacher_id uuid references public.profiles(id) on delete set null,
  capacity int not null default 12
);

-- Конкретные занятия (из шаблона на месяц вперёд), с заменами и отменами.
create table if not exists public.class_sessions (
  id uuid primary key default gen_random_uuid(),
  template_id uuid references public.class_templates(id) on delete set null,
  date date not null,
  start_time time not null,
  style text not null references public.styles(name) on update cascade,
  hall_id text not null references public.halls(id) on delete cascade,
  teacher_id uuid references public.profiles(id) on delete set null,
  replaced_teacher_id uuid references public.profiles(id) on delete set null,
  capacity int not null default 12,
  status text not null default 'scheduled' check (status in ('scheduled', 'cancelled', 'moved'))
);

-- ───────────────────────── Абонементы и записи ─────────────────────────

-- Абонемент = 1 стиль + 1 зал. starts_on пустой, пока не было первого занятия.
create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  style text not null references public.styles(name) on update cascade,
  hall_id text not null references public.halls(id),
  plan int not null check (plan in (4, 8)),
  lessons_left int not null check (lessons_left >= 0),
  valid_days int not null default 31,
  purchased_at timestamptz not null default now(),
  starts_on date,                            -- раньшее из: первое занятие / покупка + 7 дней
  frozen_days int not null default 0,
  price int not null default 0,              -- ₪
  payment_method text not null default 'cash' check (payment_method in ('cash', 'bit', 'paybox', 'bank', 'card')),
  business_id uuid references public.businesses(id)
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.class_sessions(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  membership_id uuid references public.memberships(id) on delete set null,
  is_trial boolean not null default false,
  status text not null default 'booked' check (status in ('booked', 'attended', 'missed', 'cancelled', 'late_cancel')),
  created_at timestamptz not null default now(),
  unique (session_id, student_id)
);

create table if not exists public.freeze_requests (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references public.memberships(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  days int not null check (days between 1 and 14),
  reason text not null check (reason in ('medical', 'flight')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now()
);

-- Сообщения ученицам (push). audience: 'all' или id зала.
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  audience text not null default 'all',
  body text not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Вспомогательные функции ─────────────────────────

-- Профиль текущего пользователя. security definer — чтобы не уйти в рекурсию RLS на profiles.
create or replace function public.my_profile_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.profiles where user_id = auth.uid()
$$;

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where user_id = auth.uid()
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() = 'admin', false)
$$;

-- Первый вход: связываем аккаунт Auth с профилем, который админ уже завёл (по телефону или email).
-- Если такого профиля нет — создаём новую ученицу.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  ph text := case when new.phone is null or new.phone = '' then null else '+' || ltrim(new.phone, '+') end;
begin
  update public.profiles set user_id = new.id
   where user_id is null
     and ((ph is not null and phone = ph) or (new.email is not null and lower(email) = lower(new.email)));
  if not found then
    insert into public.profiles (user_id, role, phone, email, full_name)
    values (new.id, 'student', ph, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────────────────── Представления для админки ─────────────────────────
-- security_invoker = true: к представлению применяются RLS-правила таблиц под ним.

create or replace view public.membership_status with (security_invoker = true) as
select m.*,
  case when m.starts_on is null then m.valid_days + m.frozen_days
       else (m.starts_on + m.valid_days + m.frozen_days) - current_date end as days_left
from public.memberships m;

create or replace view public.session_overview with (security_invoker = true) as
select s.*,
  (select count(*) from public.bookings b where b.session_id = s.id and b.status in ('booked', 'attended'))::int as booked
from public.class_sessions s;

create or replace view public.student_overview with (security_invoker = true) as
select p.*,
  exists (select 1 from public.bookings b join public.class_sessions s on s.id = b.session_id
          where b.student_id = p.id and b.is_trial and b.status = 'booked' and s.date >= current_date) as trial_booked,
  (select current_date - max(s.date) from public.bookings b join public.class_sessions s on s.id = b.session_id
    where b.student_id = p.id and b.status = 'attended') as last_visit_days
from public.profiles p
where p.role = 'student';

-- ───────────────────────── Права доступа (RLS) ─────────────────────────

alter table public.businesses enable row level security;
alter table public.halls enable row level security;
alter table public.styles enable row level security;
alter table public.studio_settings enable row level security;
alter table public.profiles enable row level security;
alter table public.class_templates enable row level security;
alter table public.class_sessions enable row level security;
alter table public.memberships enable row level security;
alter table public.bookings enable row level security;
alter table public.freeze_requests enable row level security;
alter table public.announcements enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

do $$
declare t text;
begin
  -- Админ может всё во всех таблицах
  foreach t in array array['businesses','halls','styles','studio_settings','profiles','class_templates',
                           'class_sessions','memberships','bookings','freeze_requests','announcements'] loop
    execute format('drop policy if exists admin_all on public.%I', t);
    execute format('create policy admin_all on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;

  -- Справочники и расписание видят все вошедшие
  foreach t in array array['businesses','halls','styles','studio_settings','class_templates','class_sessions','announcements'] loop
    execute format('drop policy if exists read_all on public.%I', t);
    execute format('create policy read_all on public.%I for select to authenticated using (true)', t);
  end loop;
end $$;

-- Профиль: каждый видит и правит свой; все видят преподавателей; преподаватель видит учениц
drop policy if exists own_profile_read on public.profiles;
create policy own_profile_read on public.profiles for select to authenticated
  using (user_id = auth.uid() or role = 'teacher' or public.my_role() = 'teacher');
drop policy if exists own_profile_update on public.profiles;
create policy own_profile_update on public.profiles for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and role = public.my_role());   -- свою роль поменять нельзя

-- Ученица: свои абонементы, записи, запросы заморозки
drop policy if exists own_memberships on public.memberships;
create policy own_memberships on public.memberships for select to authenticated
  using (student_id = public.my_profile_id() or public.my_role() = 'teacher');
drop policy if exists own_bookings_read on public.bookings;
create policy own_bookings_read on public.bookings for select to authenticated
  using (student_id = public.my_profile_id() or public.my_role() = 'teacher');
drop policy if exists own_bookings_insert on public.bookings;
create policy own_bookings_insert on public.bookings for insert to authenticated
  with check (student_id = public.my_profile_id());
drop policy if exists teacher_marks_attendance on public.bookings;
create policy teacher_marks_attendance on public.bookings for update to authenticated
  using (public.my_role() = 'teacher');
drop policy if exists own_freeze on public.freeze_requests;
create policy own_freeze on public.freeze_requests for all to authenticated
  using (student_id = public.my_profile_id())
  with check (student_id = public.my_profile_id() and status = 'pending');

-- Фото преподавателей
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
drop policy if exists avatars_admin_write on storage.objects;
create policy avatars_admin_write on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and public.is_admin()) with check (bucket_id = 'avatars' and public.is_admin());
