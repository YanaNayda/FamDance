-- ДЕМО-люди для хакатона: 4 преподавателя, 8 учениц, недельное расписание, абонементы, записи.
-- Запускать ПОСЛЕ seed.sql, в SQL Editor (под ролью postgres). Можно запускать повторно.
--
-- Аккаунты создаются только с телефоном и без пароля: войти под ними нельзя, они наполняют экраны.
-- Чтобы войти самой — создайте пользователя в Authentication → Users (см. README) и дайте ему роль.

-- Преподаватели: приглашение по телефону → триггер даст роль teacher
insert into public.staff_invites (phone, role, first_name, teacher_styles) values
  ('972502001001', 'teacher', 'Tanya',  'High Heels, Stretching'),
  ('972542001003', 'teacher', 'Vicky',  'Lady Dance, High Heels'),
  ('972522001002', 'teacher', 'Natali', 'Girly Hip-Hop'),
  ('972532001004', 'teacher', 'Valery', 'High Heels, Stretching')
on conflict (phone) do nothing;

-- Пользователи auth (только телефон). Пустые строки в token-полях нужны, иначе Auth не прочитает пользователя.
insert into auth.users (id, instance_id, aud, role, phone, phone_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data, confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, phone_change, phone_change_token, reauthentication_token)
select v.id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', v.phone, now(), now(), now(),
  '{"provider":"phone","providers":["phone"]}', '{}', '', '', '', '', '', '', '', ''
from (values
  ('00000000-0000-4000-e000-000000000001', '972502001001'),
  ('00000000-0000-4000-e000-000000000002', '972542001003'),
  ('00000000-0000-4000-e000-000000000003', '972522001002'),
  ('00000000-0000-4000-e000-000000000004', '972532001004'),
  ('00000000-0000-4000-f000-000000000001', '972501112233'),
  ('00000000-0000-4000-f000-000000000002', '972524445566'),
  ('00000000-0000-4000-f000-000000000003', '972547778899'),
  ('00000000-0000-4000-f000-000000000004', '972532223344'),
  ('00000000-0000-4000-f000-000000000005', '972585556677'),
  ('00000000-0000-4000-f000-000000000006', '972509990011'),
  ('00000000-0000-4000-f000-000000000007', '972521213434'),
  ('00000000-0000-4000-f000-000000000008', '972545657878')
) as v(id, phone)
where not exists (select 1 from auth.users u where u.id = v.id::uuid);

-- Анкеты учениц (как будто прошли регистрацию)
update public.profiles p set first_name = v.first_name, last_name = v.last_name, is_veteran = v.veteran,
  birth_date = '1995-05-20', waiver_accepted_at = coalesce(p.waiver_accepted_at, now()), language = 'ru'
from (values
  ('00000000-0000-4000-f000-000000000001', 'Maya', 'Levi', true),
  ('00000000-0000-4000-f000-000000000002', 'Anna', 'Katz', false),
  ('00000000-0000-4000-f000-000000000003', 'Dana', 'Cohen', false),
  ('00000000-0000-4000-f000-000000000004', 'Olya', 'Shir', true),
  ('00000000-0000-4000-f000-000000000005', 'Noa', 'Ben-David', true),
  ('00000000-0000-4000-f000-000000000006', 'Kate', 'Gold', false),
  ('00000000-0000-4000-f000-000000000007', 'Lior', 'Azulay', false),
  ('00000000-0000-4000-f000-000000000008', 'Shira', 'Mor', false)
) as v(id, first_name, last_name, veteran)
where p.id = v.id::uuid;

-- Недельное расписание. Вставка шаблона сама создаёт занятия на месяц вперёд (триггер из 0001).
insert into public.class_templates (style_id, hall_id, teacher_id, weekday, start_time, capacity, valid_from)
select s.id, h.id, t.id, v.weekday, v.start_time::time, v.capacity, current_date - 7
from (values
  ('High Heels',    'Bat Yam',     'Tanya',  0, '19:00', 12),
  ('Lady Dance',    'Petah Tikva', 'Vicky',  0, '20:00', 12),
  ('Girly Hip-Hop', 'Petah Tikva', 'Natali', 1, '19:00', 12),
  ('High Heels',    'Bat Yam',     'Tanya',  1, '20:00', 12),
  ('Lady Dance',    'Bat Yam',     'Vicky',  2, '19:00', 12),
  ('Girly Hip-Hop', 'Petah Tikva', 'Natali', 2, '20:00', 12),
  ('Lady Dance',    'Petah Tikva', 'Vicky',  3, '19:00', 12),
  ('High Heels',    'Bat Yam',     'Tanya',  3, '20:00', 12),
  ('Girly Hip-Hop', 'Petah Tikva', 'Natali', 3, '21:00', 12),
  ('High Heels',    'Petah Tikva', 'Tanya',  4, '19:00', 12),
  ('Lady Dance',    'Bat Yam',     'Vicky',  4, '20:00', 12),
  ('Stretching',    'Bat Yam',     'Valery', 5, '10:00', 10)
) as v(style, hall, teacher, weekday, start_time, capacity)
join public.styles s on s.name = v.style
join public.halls h on h.name = v.hall
join public.profiles t on t.first_name = v.teacher and t.role = 'teacher'
where not exists (select 1 from public.class_templates);

-- Абонементы (куплены вручную в студии) + приход занятий в журнал
with subs(id, student, style, hall, lessons, price, method, days_ago) as (values
  ('00000000-0000-4000-9000-000000000001', '00000000-0000-4000-f000-000000000001', 'High Heels',    'Bat Yam',     8, 500, 'cash',   18),
  ('00000000-0000-4000-9000-000000000002', '00000000-0000-4000-f000-000000000002', 'High Heels',    'Petah Tikva', 8, 600, 'bit',    28),
  ('00000000-0000-4000-9000-000000000003', '00000000-0000-4000-f000-000000000003', 'Girly Hip-Hop', 'Petah Tikva', 4, 400, 'paybox', 10),
  ('00000000-0000-4000-9000-000000000005', '00000000-0000-4000-f000-000000000005', 'Lady Dance',    'Bat Yam',     8, 500, 'bank',    9),
  ('00000000-0000-4000-9000-000000000007', '00000000-0000-4000-f000-000000000007', 'Lady Dance',    'Bat Yam',     4, 400, 'cash',   27),
  ('00000000-0000-4000-9000-000000000008', '00000000-0000-4000-f000-000000000008', 'Girly Hip-Hop', 'Petah Tikva', 8, 600, 'bit',    27)
), ins as (
  insert into public.subscriptions (id, student_id, style_id, hall_id, lessons, price_paid, payment_method, source, note, purchased_at)
  select x.id::uuid, x.student::uuid, s.id, h.id, x.lessons, x.price, x.method, 'manual', 'demo', now() - make_interval(days => x.days_ago)
  from subs x join public.styles s on s.name = x.style join public.halls h on h.name = x.hall
  on conflict (id) do nothing
  returning id, student_id, lessons
)
insert into public.credit_ledger (subscription_id, student_id, delta, kind, reason)
select id, student_id, lessons, 'purchase', 'demo' from ins;

-- Записи на ближайшие занятия своего стиля и зала (минус одно занятие с баланса за каждую)
with picks as (
  select s.id as sub_id, s.student_id, cs.id as session_id,
         row_number() over (partition by s.id order by cs.starts_at) as n
  from public.subscriptions s
  join public.class_sessions cs on cs.style_id = s.style_id and cs.hall_id = s.hall_id
  where cs.starts_at > now() and cs.status = 'scheduled'
), b as (
  insert into public.bookings (session_id, student_id, subscription_id)
  select session_id, student_id, sub_id from picks
  where n <= 2 and not exists (select 1 from public.bookings x where x.session_id = picks.session_id and x.student_id = picks.student_id)
  returning id, student_id, subscription_id
)
insert into public.credit_ledger (subscription_id, student_id, delta, kind, booking_id)
select subscription_id, student_id, -1, 'booking', id from b;

-- Dana просит заморозку (справка от врача)
insert into public.freeze_requests (student_id, subscription_id, days, reason)
select '00000000-0000-4000-f000-000000000003', '00000000-0000-4000-9000-000000000003', 14, 'medical'
where not exists (select 1 from public.freeze_requests);
