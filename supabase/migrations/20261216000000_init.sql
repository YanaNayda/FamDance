-- FAM Dance Studio — initial schema (spec §4 "Data").
-- Every balance change is a row in credit_ledger, so any balance can be audited later.


-- ---------- enums ----------
create type user_role as enum ('student', 'teacher', 'admin');
create type app_lang as enum ('en', 'ru', 'he');
create type price_list as enum ('veteran', 'new');
create type session_status as enum ('scheduled', 'cancelled');
create type subscription_status as enum ('pending_payment', 'pending_activation', 'active', 'frozen', 'expired');
create type subscription_source as enum ('payment', 'manual', 'import');
create type booking_status as enum ('booked', 'cancelled_on_time', 'cancelled_late');
create type attendance as enum ('attended', 'no_show', 'unmarked');
create type ledger_reason as enum ('purchase', 'booking', 'cancel_refund', 'bonus', 'studio_cancel', 'manual_adjust', 'import');
create type payment_status as enum ('pending', 'paid', 'failed', 'refunded');

-- ---------- people ----------
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role user_role not null default 'student',
  full_name text not null,
  phone text not null unique,
  email text,
  birth_date date,
  lang app_lang not null default 'en',
  is_veteran boolean not null default false,       -- open question 1: set by admin / import
  rules_accepted_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------- studio structure ----------
create table businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  grow_account_ref text                              -- Grow account per business (one per hall)
);

create table halls (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses (id),
  name text not null,
  address text not null,
  color text
);

create table styles (
  id uuid primary key default gen_random_uuid(),
  name_en text not null,
  name_ru text,
  name_he text
);

create table class_templates (
  id uuid primary key default gen_random_uuid(),
  style_id uuid not null references styles (id),
  hall_id uuid not null references halls (id),
  teacher_id uuid not null references profiles (id),
  weekday smallint not null check (weekday between 0 and 6),   -- 0 = Sunday
  start_time time not null,
  duration_min smallint not null default 60,
  capacity smallint not null default 12,                       -- open question 7
  active boolean not null default true
);

create table class_sessions (
  id uuid primary key default gen_random_uuid(),
  template_id uuid references class_templates (id),
  style_id uuid not null references styles (id),
  hall_id uuid not null references halls (id),
  teacher_id uuid not null references profiles (id),
  substitute_teacher_id uuid references profiles (id),
  starts_at timestamptz not null,
  duration_min smallint not null default 60,
  capacity smallint not null default 12,
  status session_status not null default 'scheduled',
  closed_at timestamptz,                                       -- set by the "close sessions" cron
  unique (template_id, starts_at)
);
create index on class_sessions (starts_at);

-- ---------- memberships ----------
create table plan_types (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  lessons smallint not null,
  price_list price_list not null,
  price_agorot integer not null,
  second_style_price_agorot integer,
  validity_days smallint not null default 31,
  freezable boolean not null default false,
  active boolean not null default true
);

create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles (id),
  plan_type_id uuid references plan_types (id),
  style_id uuid not null references styles (id),
  hall_id uuid not null references halls (id),
  lessons_total smallint not null,
  purchased_at timestamptz not null default now(),
  activated_at timestamptz,
  expires_at timestamptz,
  frozen_days smallint not null default 0,
  status subscription_status not null default 'pending_activation',
  source subscription_source not null default 'payment'
);
create index on subscriptions (student_id);

create table credit_ledger (
  id bigint generated always as identity primary key,
  subscription_id uuid not null references subscriptions (id),
  delta smallint not null,                                     -- +n / -1
  reason ledger_reason not null,
  booking_id uuid,
  actor_id uuid references profiles (id),                      -- who made the change
  note text,                                                   -- why (required for manual_adjust)
  created_at timestamptz not null default now()
);
create index on credit_ledger (subscription_id);

create view subscription_balances with (security_invoker = true) as
  select s.*, coalesce(sum(l.delta), 0)::int as lessons_left
  from subscriptions s left join credit_ledger l on l.subscription_id = s.id
  group by s.id;

create table bookings (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references class_sessions (id),
  student_id uuid not null references profiles (id),
  subscription_id uuid references subscriptions (id),
  status booking_status not null default 'booked',
  attendance attendance not null default 'unmarked',
  created_at timestamptz not null default now(),
  cancelled_at timestamptz
);
create unique index bookings_one_active_per_session on bookings (session_id, student_id) where status = 'booked';

create table freezes (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references subscriptions (id),
  starts_on date not null,
  days smallint not null check (days > 0),
  actor_id uuid references profiles (id),
  note text
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses (id),
  student_id uuid not null references profiles (id),
  subscription_id uuid references subscriptions (id),
  amount_agorot integer not null,
  grow_transaction_id text unique,                             -- idempotency for the webhook
  status payment_status not null default 'pending',
  raw jsonb,
  created_at timestamptz not null default now()
);

create table push_tokens (
  user_id uuid not null references profiles (id) on delete cascade,
  token text not null,
  platform text,
  primary key (user_id, token)
);

create table audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references profiles (id),
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb,
  created_at timestamptz not null default now()
);

-- ---------- helpers for RLS ----------
create or replace function current_role_is(r user_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = r);
$$;

create or replace function teaches_session(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from class_sessions
    where id = sid and auth.uid() in (teacher_id, substitute_teacher_id)
  );
$$;

create or replace function teaches_student(stu uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from bookings b join class_sessions s on s.id = b.session_id
    where b.student_id = stu and auth.uid() in (s.teacher_id, s.substitute_teacher_id)
  );
$$;

-- ---------- row level security ----------
-- Students: only their own data. Teachers: their sessions, those bookings and balances.
-- Admins: everything. Writes that change balances go through server functions (phase 1),
-- not direct table writes.
alter table profiles enable row level security;
alter table businesses enable row level security;
alter table halls enable row level security;
alter table styles enable row level security;
alter table class_templates enable row level security;
alter table class_sessions enable row level security;
alter table plan_types enable row level security;
alter table subscriptions enable row level security;
alter table credit_ledger enable row level security;
alter table bookings enable row level security;
alter table freezes enable row level security;
alter table payments enable row level security;
alter table push_tokens enable row level security;
alter table audit_log enable row level security;

-- Public catalogue: any signed-in user can read.
create policy "read catalogue" on businesses for select to authenticated using (true);
create policy "read catalogue" on halls for select to authenticated using (true);
create policy "read catalogue" on styles for select to authenticated using (true);
create policy "read catalogue" on class_templates for select to authenticated using (true);
create policy "read catalogue" on class_sessions for select to authenticated using (true);
create policy "read catalogue" on plan_types for select to authenticated using (true);

-- Admin: full access everywhere.
create policy "admin all" on profiles for all to authenticated using (current_role_is('admin')) with check (current_role_is('admin'));
create policy "admin all" on businesses for all to authenticated using (current_role_is('admin')) with check (current_role_is('admin'));
create policy "admin all" on halls for all to authenticated using (current_role_is('admin')) with check (current_role_is('admin'));
create policy "admin all" on styles for all to authenticated using (current_role_is('admin')) with check (current_role_is('admin'));
create policy "admin all" on class_templates for all to authenticated using (current_role_is('admin')) with check (current_role_is('admin'));
create policy "admin all" on class_sessions for all to authenticated using (current_role_is('admin')) with check (current_role_is('admin'));
create policy "admin all" on plan_types for all to authenticated using (current_role_is('admin')) with check (current_role_is('admin'));
create policy "admin all" on subscriptions for all to authenticated using (current_role_is('admin')) with check (current_role_is('admin'));
create policy "admin all" on credit_ledger for all to authenticated using (current_role_is('admin')) with check (current_role_is('admin'));
create policy "admin all" on bookings for all to authenticated using (current_role_is('admin')) with check (current_role_is('admin'));
create policy "admin all" on freezes for all to authenticated using (current_role_is('admin')) with check (current_role_is('admin'));
create policy "admin all" on payments for all to authenticated using (current_role_is('admin')) with check (current_role_is('admin'));
create policy "admin read" on audit_log for select to authenticated using (current_role_is('admin'));

-- Profiles: own row (students can't change their own role — see trigger below).
create policy "own profile read" on profiles for select to authenticated using (id = auth.uid());
create policy "own profile insert" on profiles for insert to authenticated with check (id = auth.uid() and role = 'student');
create policy "own profile update" on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "teacher reads own students" on profiles for select to authenticated using (teaches_student(id));

create or replace function prevent_role_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and not current_role_is('admin') then
    raise exception 'only admins can change roles';
  end if;
  return new;
end $$;
create trigger profiles_role_guard before update on profiles for each row execute function prevent_role_change();

-- Students: own memberships, ledger, bookings, payments, freezes.
create policy "own subscriptions" on subscriptions for select to authenticated using (student_id = auth.uid());
create policy "own ledger" on credit_ledger for select to authenticated
  using (exists (select 1 from subscriptions s where s.id = subscription_id and s.student_id = auth.uid()));
create policy "own bookings" on bookings for select to authenticated using (student_id = auth.uid());
create policy "own payments" on payments for select to authenticated using (student_id = auth.uid());
create policy "own freezes" on freezes for select to authenticated
  using (exists (select 1 from subscriptions s where s.id = subscription_id and s.student_id = auth.uid()));
create policy "own push tokens" on push_tokens for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Teachers: bookings of their sessions (read), balances of their students (read).
create policy "teacher reads bookings" on bookings for select to authenticated using (teaches_session(session_id));
create policy "teacher reads subscriptions" on subscriptions for select to authenticated using (teaches_student(student_id));
create policy "teacher reads ledger" on credit_ledger for select to authenticated
  using (exists (select 1 from subscriptions s where s.id = subscription_id and teaches_student(s.student_id)));
-- Attendance marking and substitutes go through mark_attendance / set_substitute (phase 1),
-- so teachers get no direct UPDATE rights and can never change a balance.
