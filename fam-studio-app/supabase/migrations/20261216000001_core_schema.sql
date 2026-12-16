-- FAM dance studio: core schema for phase 1 (schedule, manual subscriptions, booking, attendance).
-- Rules mirror packages/rules/src/index.ts. Keep both in sync.

-- ============================================================== types
create type public.app_role as enum ('student', 'teacher', 'admin');
create type public.booking_status as enum ('booked', 'cancelled', 'late_cancelled', 'studio_cancelled');
create type public.attendance_mark as enum ('unmarked', 'attended', 'absent');
create type public.session_status as enum ('scheduled', 'cancelled');
create type public.ledger_kind as enum ('purchase', 'booking', 'refund', 'studio_cancel', 'bonus', 'bonus_reversal', 'manual');
create type public.price_tier as enum ('new', 'veteran');

-- ============================================================== clock
-- app_now() is the only source of "now" in the rules. fake_now lets tests move time;
-- it must stay NULL in production. Only the service role can write it (RLS on, no policies).
create table public.app_clock (
  id boolean primary key default true check (id),
  fake_now timestamptz
);
insert into public.app_clock default values;

create function public.app_now() returns timestamptz
language sql stable security definer set search_path = public as $$
  select coalesce((select fake_now from public.app_clock), now())
$$;

-- Calendar date in the studio's time zone.
create function public.local_date(ts timestamptz) returns date
language sql immutable as $$ select (ts at time zone 'Asia/Jerusalem')::date $$;

-- ============================================================== reference data
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table public.halls (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null default '',
  business_id uuid references public.businesses (id),
  created_at timestamptz not null default now()
);

create table public.styles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'student',
  phone text unique,
  first_name text,
  last_name text,
  email text,
  birth_date date,
  language text not null default 'en' check (language in ('en', 'ru')),
  is_veteran boolean not null default false,
  waiver_accepted_at timestamptz,
  created_at timestamptz not null default now()
);

-- Staff are invited by phone; the role is applied when they first sign in.
create table public.staff_invites (
  phone text primary key,
  role public.app_role not null check (role <> 'student'),
  first_name text,
  last_name text,
  created_at timestamptz not null default now()
);

create table public.plan_types (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  lessons int not null check (lessons > 0),
  tier public.price_tier not null,
  price numeric(10, 2) not null,
  freezable boolean not null default false,
  active boolean not null default true
);

-- Second-style discount: price of the second subscription by tier and both sizes (phase 2 uses it).
create table public.second_style_prices (
  tier public.price_tier not null,
  first_lessons int not null,
  second_lessons int not null,
  price numeric(10, 2) not null,
  primary key (tier, first_lessons, second_lessons)
);

-- ============================================================== schedule
create table public.class_templates (
  id uuid primary key default gen_random_uuid(),
  style_id uuid not null references public.styles (id),
  hall_id uuid not null references public.halls (id),
  teacher_id uuid references public.profiles (id),
  weekday smallint not null check (weekday between 0 and 6), -- 0 = Sunday
  start_time time not null,
  duration_min int not null default 60 check (duration_min > 0),
  capacity int not null default 12 check (capacity > 0),
  valid_from date not null default current_date,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.class_sessions (
  id uuid primary key default gen_random_uuid(),
  template_id uuid references public.class_templates (id) on delete set null,
  style_id uuid not null references public.styles (id),
  hall_id uuid not null references public.halls (id),
  teacher_id uuid references public.profiles (id),
  substitute_teacher_id uuid references public.profiles (id),
  starts_at timestamptz not null,
  session_date date generated always as ((starts_at at time zone 'Asia/Jerusalem')::date) stored,
  duration_min int not null default 60,
  capacity int not null default 12 check (capacity > 0),
  status public.session_status not null default 'scheduled',
  cancel_reason text,
  created_at timestamptz not null default now(),
  unique (template_id, session_date)
);
create index class_sessions_starts_at_idx on public.class_sessions (starts_at);

-- ============================================================== subscriptions & bookings
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  plan_type_id uuid references public.plan_types (id),
  style_id uuid not null references public.styles (id),
  hall_id uuid not null references public.halls (id),
  lessons int not null check (lessons > 0),
  price_paid numeric(10, 2),
  purchased_at timestamptz not null default public.app_now(),
  extension_days int not null default 0,
  source text not null check (source in ('manual', 'payment', 'import')),
  note text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);
create index subscriptions_student_idx on public.subscriptions (student_id);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.class_sessions (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  subscription_id uuid not null references public.subscriptions (id),
  status public.booking_status not null default 'booked',
  attendance public.attendance_mark not null default 'unmarked',
  booked_at timestamptz not null default public.app_now(),
  cancelled_at timestamptz,
  marked_by uuid references public.profiles (id),
  marked_at timestamptz
);
create unique index bookings_one_active_per_session
  on public.bookings (session_id, student_id) where status in ('booked', 'late_cancelled');
create index bookings_student_idx on public.bookings (student_id);
create index bookings_subscription_idx on public.bookings (subscription_id);

-- Every change to a lesson balance is a row here; balance = sum(delta).
create table public.credit_ledger (
  id bigint generated always as identity primary key,
  subscription_id uuid not null references public.subscriptions (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  delta int not null,
  kind public.ledger_kind not null,
  booking_id uuid references public.bookings (id),
  reason text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default public.app_now()
);
create index credit_ledger_subscription_idx on public.credit_ledger (subscription_id);
create index credit_ledger_booking_idx on public.credit_ledger (booking_id);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid,
  action text not null,
  entity_id uuid,
  details jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================== role helpers
create function public.current_role_name() returns public.app_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
$$;

-- New auth user -> profile. Invited staff get their role.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_inv public.staff_invites;
begin
  select * into v_inv from public.staff_invites where phone = new.phone;
  insert into public.profiles (id, phone, email, role, first_name, last_name)
  values (new.id, nullif(new.phone, ''), new.email, coalesce(v_inv.role, 'student'), v_inv.first_name, v_inv.last_name);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================== subscription state
-- Mirrors subscriptionState(): validity starts on the first class used, no later than
-- purchase + 7 days, and lasts 31 calendar days plus extensions.
create function public.sub_state_calc(
  p_purchased_at timestamptz, p_extension int, p_first_class date, p_today date,
  out status text, out start_date date, out last_valid_date date, out activation_deadline date)
language plpgsql immutable as $$
begin
  activation_deadline := public.local_date(p_purchased_at) + 7;
  if p_first_class is not null then
    start_date := least(p_first_class, activation_deadline);
  elsif p_today >= activation_deadline then
    start_date := activation_deadline;
  end if;
  if start_date is null then
    status := 'pending_activation';
    return;
  end if;
  last_valid_date := start_date + (31 - 1) + p_extension;
  status := case when p_today > last_valid_date then 'expired' else 'active' end;
end $$;

-- Security invoker: callers only see their own rows through RLS.
create function public.sub_balance(p_sub uuid) returns int
language sql stable set search_path = public as $$
  select coalesce(sum(delta), 0)::int from public.credit_ledger where subscription_id = p_sub
$$;

create function public.sub_first_counted_date(p_sub uuid) returns date
language sql stable set search_path = public as $$
  select min(cs.session_date)
  from public.bookings b join public.class_sessions cs on cs.id = b.session_id
  where b.subscription_id = p_sub and b.status in ('booked', 'late_cancelled')
$$;

create view public.subscription_status_v with (security_invoker = true) as
select s.id, s.student_id, s.style_id, sty.name as style_name, s.hall_id, h.name as hall_name,
       s.lessons, s.purchased_at, s.extension_days, s.source, s.note,
       st.status, st.start_date, st.last_valid_date, st.activation_deadline,
       public.sub_balance(s.id) as balance
from public.subscriptions s
join public.styles sty on sty.id = s.style_id
join public.halls h on h.id = s.hall_id
cross join lateral public.sub_state_calc(
  s.purchased_at, s.extension_days, public.sub_first_counted_date(s.id), public.local_date(public.app_now())) st;

-- ============================================================== public schedule views
-- Definer views on purpose: students need teacher names and booked counts, not other rows.
create view public.teachers_v as
select id, first_name, last_name, role from public.profiles where role in ('teacher', 'admin');

create view public.schedule_v as
select cs.id, cs.template_id, cs.starts_at, cs.session_date, cs.duration_min, cs.capacity, cs.status, cs.cancel_reason,
       cs.style_id, sty.name as style_name,
       cs.hall_id, h.name as hall_name, h.address as hall_address,
       cs.teacher_id, concat_ws(' ', t.first_name, t.last_name) as teacher_name,
       cs.substitute_teacher_id, concat_ws(' ', sub.first_name, sub.last_name) as substitute_name,
       (select count(*) from public.bookings b where b.session_id = cs.id and b.status = 'booked')::int as booked_count
from public.class_sessions cs
join public.styles sty on sty.id = cs.style_id
join public.halls h on h.id = cs.hall_id
left join public.profiles t on t.id = cs.teacher_id
left join public.profiles sub on sub.id = cs.substitute_teacher_id;

revoke all on public.teachers_v, public.schedule_v from anon;
grant select on public.teachers_v, public.schedule_v to authenticated;

-- ============================================================== bonus
-- Mirrors bonusAwards(): 8 attended in a row of one style = +1 lesson. Late cancel or a
-- marked absence resets. Idempotent: adds missing bonuses, reverses ones no longer earned.
create function public.recompute_bonus(p_student uuid, p_style uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  r record;
  v_count int := 0;
  v_awards uuid[] := '{}';
begin
  for r in
    select b.id, b.status, b.attendance
    from public.bookings b join public.class_sessions cs on cs.id = b.session_id
    where b.student_id = p_student and cs.style_id = p_style
    order by cs.starts_at, b.booked_at
  loop
    if r.status = 'late_cancelled' or (r.status = 'booked' and r.attendance = 'absent') then
      v_count := 0;
    elsif r.status = 'booked' and r.attendance = 'attended' then
      v_count := v_count + 1;
      if v_count = 8 then
        v_awards := v_awards || r.id;
        v_count := 0;
      end if;
    end if;
  end loop;

  insert into public.credit_ledger (subscription_id, student_id, delta, kind, booking_id, reason)
  select b.subscription_id, b.student_id, 1, 'bonus', b.id, '8 classes in a row'
  from public.bookings b
  where b.id = any (v_awards)
    and coalesce((select sum(l.delta) from public.credit_ledger l
                  where l.booking_id = b.id and l.kind in ('bonus', 'bonus_reversal')), 0) = 0;

  insert into public.credit_ledger (subscription_id, student_id, delta, kind, booking_id, reason)
  select l.subscription_id, l.student_id, -1, 'bonus_reversal', l.booking_id, 'streak changed'
  from (select booking_id, subscription_id, student_id, sum(delta) as total
        from public.credit_ledger
        where student_id = p_student and kind in ('bonus', 'bonus_reversal')
        group by booking_id, subscription_id, student_id) l
  join public.bookings b on b.id = l.booking_id
  join public.class_sessions cs on cs.id = b.session_id
  where l.total > 0 and cs.style_id = p_style and not (l.booking_id = any (v_awards));
end $$;

-- ============================================================== student actions
create function public.complete_registration(
  p_first_name text, p_last_name text, p_email text, p_birth_date date, p_language text, p_accept_waiver boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'AUTH:not_authenticated'; end if;
  if coalesce(trim(p_first_name), '') = '' or coalesce(trim(p_last_name), '') = '' then
    raise exception 'REGISTRATION:name_required';
  end if;
  if not coalesce(p_accept_waiver, false) then raise exception 'REGISTRATION:waiver_required'; end if;
  update public.profiles
     set first_name = trim(p_first_name), last_name = trim(p_last_name),
         email = nullif(trim(p_email), ''), birth_date = p_birth_date,
         language = coalesce(p_language, language),
         waiver_accepted_at = coalesce(waiver_accepted_at, public.app_now())
   where id = auth.uid();
end $$;

create function public.set_language(p_language text) returns void
language sql security definer set search_path = public as $$
  update public.profiles set language = p_language where id = auth.uid();
$$;

-- Mirrors decideBooking(). Error messages are codes the app translates: BOOKING:<reason>.
create function public.book_session(p_session_id uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_now timestamptz := public.app_now();
  v_today date := public.local_date(public.app_now());
  v_s public.class_sessions;
  v_waiver timestamptz;
  v_any_valid boolean := false;
  v_pick uuid;
  v_pick_last date;
  v_pick_purchased timestamptz;
  v_first date;
  st record;
  r record;
  v_id uuid;
begin
  if v_uid is null then raise exception 'AUTH:not_authenticated'; end if;

  select * into v_s from public.class_sessions where id = p_session_id for update;
  if not found then raise exception 'BOOKING:session_not_found'; end if;
  if v_s.status = 'cancelled' then raise exception 'BOOKING:session_cancelled'; end if;
  if exists (select 1 from public.bookings
             where session_id = p_session_id and student_id = v_uid and status in ('booked', 'late_cancelled')) then
    raise exception 'BOOKING:already_booked';
  end if;
  if v_s.starts_at - v_now < interval '2 hours' then raise exception 'BOOKING:registration_closed'; end if;

  select waiver_accepted_at into v_waiver from public.profiles where id = v_uid;
  if v_waiver is null then raise exception 'BOOKING:waiver_required'; end if;

  if (select count(*) from public.bookings where session_id = p_session_id and status = 'booked') >= v_s.capacity then
    raise exception 'BOOKING:session_full';
  end if;

  if not exists (select 1 from public.subscriptions where student_id = v_uid and style_id = v_s.style_id) then
    raise exception 'BOOKING:no_subscription';
  end if;
  if not exists (select 1 from public.subscriptions
                 where student_id = v_uid and style_id = v_s.style_id and hall_id = v_s.hall_id) then
    raise exception 'BOOKING:wrong_hall';
  end if;

  for r in
    select * from public.subscriptions
    where student_id = v_uid and style_id = v_s.style_id and hall_id = v_s.hall_id
    order by purchased_at
    for update
  loop
    v_first := least(coalesce(public.sub_first_counted_date(r.id), v_s.session_date), v_s.session_date);
    select * into st from public.sub_state_calc(r.purchased_at, r.extension_days, v_first, v_today);
    continue when st.start_date is null
              or v_s.session_date < st.start_date
              or v_s.session_date > st.last_valid_date;
    v_any_valid := true;
    continue when public.sub_balance(r.id) <= 0;
    if v_pick is null or st.last_valid_date < v_pick_last
       or (st.last_valid_date = v_pick_last and r.purchased_at < v_pick_purchased) then
      v_pick := r.id;
      v_pick_last := st.last_valid_date;
      v_pick_purchased := r.purchased_at;
    end if;
  end loop;

  if not v_any_valid then raise exception 'BOOKING:subscription_expired'; end if;
  if v_pick is null then raise exception 'BOOKING:no_balance'; end if;

  insert into public.bookings (session_id, student_id, subscription_id)
  values (p_session_id, v_uid, v_pick)
  returning id into v_id;

  insert into public.credit_ledger (subscription_id, student_id, delta, kind, booking_id, created_by)
  values (v_pick, v_uid, -1, 'booking', v_id, v_uid);

  return v_id;
end $$;

-- Mirrors decideCancel(): >= 24h before -> lesson returns; later -> late (lesson used).
create function public.cancel_booking(p_booking_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_now timestamptz := public.app_now();
  v record;
begin
  select b.*, cs.starts_at, cs.style_id into v
  from public.bookings b join public.class_sessions cs on cs.id = b.session_id
  where b.id = p_booking_id
  for update of b;

  if not found or v.student_id is distinct from v_uid then raise exception 'CANCEL:not_found'; end if;
  if v.status <> 'booked' then raise exception 'CANCEL:not_booked'; end if;
  if v.starts_at <= v_now then raise exception 'CANCEL:not_allowed'; end if;

  if v.starts_at - v_now >= interval '24 hours' then
    update public.bookings set status = 'cancelled', cancelled_at = v_now where id = p_booking_id;
    insert into public.credit_ledger (subscription_id, student_id, delta, kind, booking_id, created_by)
    values (v.subscription_id, v.student_id, 1, 'refund', p_booking_id, v_uid);
    return 'refund';
  end if;

  update public.bookings set status = 'late_cancelled', cancelled_at = v_now where id = p_booking_id;
  perform public.recompute_bonus(v.student_id, v.style_id);
  return 'late';
end $$;

-- ============================================================== teacher actions
create function public.session_roster(p_session_id uuid)
returns table (booking_id uuid, student_id uuid, first_name text, last_name text, phone text,
               status public.booking_status, attendance public.attendance_mark, balance int, last_valid_date date)
language plpgsql security definer set search_path = public as $$
begin
  if not (public.is_admin() or exists (
      select 1 from public.class_sessions
      where id = p_session_id and auth.uid() in (teacher_id, substitute_teacher_id))) then
    raise exception 'ROSTER:forbidden';
  end if;
  return query
  select b.id, p.id, p.first_name, p.last_name, p.phone, b.status, b.attendance,
         public.sub_balance(b.subscription_id), v.last_valid_date
  from public.bookings b
  join public.profiles p on p.id = b.student_id
  join public.subscriptions s on s.id = b.subscription_id
  cross join lateral public.sub_state_calc(
    s.purchased_at, s.extension_days, public.sub_first_counted_date(s.id), public.local_date(public.app_now())) v
  where b.session_id = p_session_id
  order by b.status, p.first_name, p.last_name;
end $$;

create function public.mark_attendance(p_booking_id uuid, p_mark public.attendance_mark) returns void
language plpgsql security definer set search_path = public as $$
declare
  v record;
begin
  select b.*, cs.teacher_id, cs.substitute_teacher_id, cs.session_date, cs.style_id into v
  from public.bookings b join public.class_sessions cs on cs.id = b.session_id
  where b.id = p_booking_id
  for update of b;

  if not found then raise exception 'ATTENDANCE:not_found'; end if;
  -- coalesce: "uid in (teacher, NULL)" is NULL, not false, when there is no substitute.
  if not (public.is_admin()
          or coalesce(auth.uid() = v.teacher_id, false)
          or coalesce(auth.uid() = v.substitute_teacher_id, false)) then
    raise exception 'ATTENDANCE:forbidden';
  end if;
  if v.status <> 'booked' then raise exception 'ATTENDANCE:not_booked'; end if;
  if v.session_date > public.local_date(public.app_now()) then raise exception 'ATTENDANCE:too_early'; end if;

  update public.bookings
     set attendance = p_mark, marked_by = auth.uid(), marked_at = public.app_now()
   where id = p_booking_id;
  perform public.recompute_bonus(v.student_id, v.style_id);
end $$;

-- ============================================================== admin actions
create function public.add_manual_subscription(
  p_student_id uuid, p_plan_type_id uuid, p_style_id uuid, p_hall_id uuid, p_note text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_plan public.plan_types;
  v_id uuid;
begin
  if not public.is_admin() then raise exception 'ADMIN:forbidden'; end if;
  select * into v_plan from public.plan_types where id = p_plan_type_id;
  if not found then raise exception 'ADMIN:plan_not_found'; end if;
  if not exists (select 1 from public.profiles where id = p_student_id and role = 'student') then
    raise exception 'ADMIN:student_not_found';
  end if;

  insert into public.subscriptions (student_id, plan_type_id, style_id, hall_id, lessons, price_paid, source, note, created_by)
  values (p_student_id, p_plan_type_id, p_style_id, p_hall_id, v_plan.lessons, v_plan.price, 'manual', p_note, auth.uid())
  returning id into v_id;

  insert into public.credit_ledger (subscription_id, student_id, delta, kind, reason, created_by)
  values (v_id, p_student_id, v_plan.lessons, 'purchase', coalesce(p_note, 'manual entry'), auth.uid());

  insert into public.audit_log (actor, action, entity_id, details)
  values (auth.uid(), 'add_manual_subscription', v_id,
          jsonb_build_object('student', p_student_id, 'plan', v_plan.name, 'note', p_note));
  return v_id;
end $$;

-- Studio cancels a class: each booked student gets the lesson back and +7 days validity.
create function public.cancel_session(p_session_id uuid, p_reason text default null) returns int
language plpgsql security definer set search_path = public as $$
declare
  v_s public.class_sessions;
  r record;
  v_n int := 0;
begin
  if not public.is_admin() then raise exception 'ADMIN:forbidden'; end if;
  select * into v_s from public.class_sessions where id = p_session_id for update;
  if not found then raise exception 'ADMIN:session_not_found'; end if;
  if v_s.status = 'cancelled' then raise exception 'ADMIN:already_cancelled'; end if;

  update public.class_sessions set status = 'cancelled', cancel_reason = p_reason where id = p_session_id;

  for r in
    select * from public.bookings
    where session_id = p_session_id and status in ('booked', 'late_cancelled')
    for update
  loop
    update public.bookings set status = 'studio_cancelled' where id = r.id;
    insert into public.credit_ledger (subscription_id, student_id, delta, kind, booking_id, reason, created_by)
    values (r.subscription_id, r.student_id, 1, 'studio_cancel', r.id, p_reason, auth.uid());
    update public.subscriptions set extension_days = extension_days + 7 where id = r.subscription_id;
    perform public.recompute_bonus(r.student_id, v_s.style_id);
    v_n := v_n + 1;
  end loop;

  insert into public.audit_log (actor, action, entity_id, details)
  values (auth.uid(), 'cancel_session', p_session_id, jsonb_build_object('reason', p_reason, 'affected', v_n));
  return v_n;
end $$;

-- Weekly templates -> dated sessions for the coming month (idempotent).
create function public.generate_sessions(p_days int default 31) returns int
language plpgsql security definer set search_path = public as $$
declare
  v_n int;
begin
  insert into public.class_sessions (template_id, style_id, hall_id, teacher_id, starts_at, duration_min, capacity)
  select t.id, t.style_id, t.hall_id, t.teacher_id,
         (d::date + t.start_time) at time zone 'Asia/Jerusalem', t.duration_min, t.capacity
  from public.class_templates t
  cross join generate_series(public.local_date(public.app_now()),
                             public.local_date(public.app_now()) + p_days, interval '1 day') d
  where t.active and extract(dow from d) = t.weekday and d::date >= t.valid_from
  on conflict (template_id, session_date) do nothing;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

create function public.on_template_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.generate_sessions(31);
  return null;
end $$;

create trigger class_templates_generate
  after insert or update on public.class_templates
  for each statement execute function public.on_template_change();

-- ============================================================== row level security
alter table public.app_clock enable row level security;
alter table public.businesses enable row level security;
alter table public.halls enable row level security;
alter table public.styles enable row level security;
alter table public.profiles enable row level security;
alter table public.staff_invites enable row level security;
alter table public.plan_types enable row level security;
alter table public.second_style_prices enable row level security;
alter table public.class_templates enable row level security;
alter table public.class_sessions enable row level security;
alter table public.subscriptions enable row level security;
alter table public.bookings enable row level security;
alter table public.credit_ledger enable row level security;
alter table public.audit_log enable row level security;

-- Reference data: everyone signed in reads, only admins write.
do $$
declare t text;
begin
  foreach t in array array['businesses', 'halls', 'styles', 'plan_types', 'second_style_prices', 'class_templates', 'class_sessions']
  loop
    execute format('create policy %I on public.%I for select to authenticated using (true)', t || '_read', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t || '_admin_write', t);
  end loop;
end $$;

create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

create policy staff_invites_admin on public.staff_invites for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Balances and bookings: read own (or admin). All writes go through the functions above.
create policy subscriptions_read on public.subscriptions for select to authenticated
  using (student_id = auth.uid() or public.is_admin());
create policy bookings_read on public.bookings for select to authenticated
  using (student_id = auth.uid() or public.is_admin());
create policy credit_ledger_read on public.credit_ledger for select to authenticated
  using (student_id = auth.uid() or public.is_admin());
create policy audit_log_read on public.audit_log for select to authenticated
  using (public.is_admin());

-- Nothing in this schema is for anonymous users.
revoke all on all tables in schema public from anon;

-- Internal functions are not part of the API.
revoke execute on function public.recompute_bonus(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.generate_sessions(int) from public, anon, authenticated;
revoke execute on function public.on_template_change() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
