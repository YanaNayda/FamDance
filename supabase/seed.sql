-- Тестовые данные FAM Dance Studio. Запускать ПОСЛЕ schema.sql, один раз.
-- ⚠️ Перед запуском замените телефоны/email админов (строки с ADMIN) на настоящие —
-- по ним триггер свяжет аккаунт при первом входе и даст роль admin.

insert into public.businesses (id, name) values
  ('00000000-0000-0000-0000-0000000000b1', 'Business 1'),
  ('00000000-0000-0000-0000-0000000000b2', 'Business 2')
on conflict (id) do nothing;

insert into public.halls (id, name_en, name_ru, name_he, business_id, color) values
  ('BY', 'Bat Yam', 'Бат-Ям', 'בת ים', '00000000-0000-0000-0000-0000000000b1', '#E07ACF'),
  ('PT', 'Petah Tikva', 'Петах-Тиква', 'פתח תקווה', '00000000-0000-0000-0000-0000000000b2', '#8E9BEA')
on conflict (id) do nothing;

insert into public.styles (name) values ('High Heels'), ('Lady Dance'), ('Girly Hip-Hop'), ('Stretching')
on conflict do nothing;

insert into public.studio_settings (id, studio_name, rules, prices) values (1, 'FAM Dance Studio',
  '{"membershipDays":31,"activationMaxDays":7,"cancelBeforeHours":24,"bookingClosesHours":2,"bonusStreak":8,"freezeMaxDays":14,"studioCancelBonusLessons":1,"studioCancelExtendDays":7,"defaultCapacity":12,"teacherReplacementCounts":true,"unmarkedBookingIsCharged":true,"trialOncePerStudent":true,"allowPrepurchase":true,"refundsAllowed":false}',
  '{"veteran8":500,"veteran4":350,"veteranSecond88":400,"veteranSecond84":260,"veteranSecond44":280,"new8":600,"new4":400,"newSecond88":450,"newSecond84":250,"newSecond44":300,"trial":70,"single":100}')
on conflict (id) do nothing;

-- Админы (ADMIN: замените телефон/email на настоящие)
insert into public.profiles (id, role, full_name, phone, email) values
  ('00000000-0000-0000-0000-00000000a001', 'admin', 'Admin 1', '+972500000001', 'admin1@example.com'),
  ('00000000-0000-0000-0000-00000000a002', 'admin', 'Admin 2', '+972500000002', 'admin2@example.com')
on conflict (id) do nothing;

-- Преподаватели
insert into public.profiles (id, role, full_name, phone, email, styles) values
  ('00000000-0000-0000-0000-0000000000c1', 'teacher', 'Tanya',  '+972502001001', 'tanya@famdance.co.il',  'High Heels, Stretching'),
  ('00000000-0000-0000-0000-0000000000c2', 'teacher', 'Natali', '+972522001002', 'natali@famdance.co.il', 'Girly Hip-Hop'),
  ('00000000-0000-0000-0000-0000000000c3', 'teacher', 'Vicky',  '+972542001003', 'vicky@famdance.co.il',  'Lady Dance, High Heels'),
  ('00000000-0000-0000-0000-0000000000c4', 'teacher', 'Valery', '+972532001004', 'valery@famdance.co.il', 'High Heels, Stretching')
on conflict (id) do nothing;

-- Ученицы
insert into public.profiles (id, role, full_name, phone, home_hall_id, veteran, used_trial) values
  ('00000000-0000-0000-0000-0000000000d1', 'student', 'Maya Levi',     '+972501112233', 'BY', true,  true),
  ('00000000-0000-0000-0000-0000000000d2', 'student', 'Anna Katz',     '+972524445566', 'PT', false, true),
  ('00000000-0000-0000-0000-0000000000d3', 'student', 'Dana Cohen',    '+972547778899', 'PT', false, true),
  ('00000000-0000-0000-0000-0000000000d4', 'student', 'Olya Shir',     '+972532223344', 'BY', true,  true),
  ('00000000-0000-0000-0000-0000000000d5', 'student', 'Noa Ben-David', '+972585556677', 'BY', true,  true),
  ('00000000-0000-0000-0000-0000000000d6', 'student', 'Kate Gold',     '+972509990011', 'PT', false, false),
  ('00000000-0000-0000-0000-0000000000d7', 'student', 'Lior Azulay',   '+972521213434', 'BY', false, true),
  ('00000000-0000-0000-0000-0000000000d8', 'student', 'Shira Mor',     '+972545657878', 'PT', false, true)
on conflict (id) do nothing;

-- Шаблон недели
insert into public.class_templates (day, start_time, style, hall_id, teacher_id, capacity)
select * from (values
  ('sun', '19:00'::time, 'High Heels',    'BY', '00000000-0000-0000-0000-0000000000c1'::uuid, 12),
  ('sun', '20:00', 'Lady Dance',    'PT', '00000000-0000-0000-0000-0000000000c3', 12),
  ('mon', '19:00', 'Girly Hip-Hop', 'PT', '00000000-0000-0000-0000-0000000000c2', 12),
  ('mon', '20:00', 'High Heels',    'BY', '00000000-0000-0000-0000-0000000000c1', 12),
  ('tue', '19:00', 'Lady Dance',    'BY', '00000000-0000-0000-0000-0000000000c3', 12),
  ('tue', '20:00', 'Girly Hip-Hop', 'PT', '00000000-0000-0000-0000-0000000000c2', 12),
  ('wed', '19:00', 'Lady Dance',    'PT', '00000000-0000-0000-0000-0000000000c3', 12),
  ('wed', '19:00', 'High Heels',    'BY', '00000000-0000-0000-0000-0000000000c1', 12),
  ('wed', '20:00', 'High Heels',    'BY', '00000000-0000-0000-0000-0000000000c1', 12),
  ('wed', '21:00', 'Girly Hip-Hop', 'PT', '00000000-0000-0000-0000-0000000000c2', 12),
  ('thu', '19:00', 'High Heels',    'PT', '00000000-0000-0000-0000-0000000000c1', 12),
  ('thu', '20:00', 'Lady Dance',    'BY', '00000000-0000-0000-0000-0000000000c3', 12),
  ('fri', '10:00', 'Stretching',    'BY', '00000000-0000-0000-0000-0000000000c4', 10)
) v(day, start_time, style, hall_id, teacher_id, capacity)
where not exists (select 1 from public.class_templates);

-- Занятия на 4 недели вперёд из шаблона
insert into public.class_sessions (template_id, date, start_time, style, hall_id, teacher_id, capacity)
select t.id, d::date, t.start_time, t.style, t.hall_id, t.teacher_id, t.capacity
from public.class_templates t
cross join generate_series(current_date, current_date + 27, interval '1 day') d
where t.day = (array['sun','mon','tue','wed','thu','fri','sat'])[extract(dow from d)::int + 1]
  and not exists (select 1 from public.class_sessions);

-- Абонементы
insert into public.memberships (student_id, style, hall_id, plan, lessons_left, starts_on, price, payment_method, business_id)
select * from (values
  ('00000000-0000-0000-0000-0000000000d1'::uuid, 'High Heels',    'BY', 8, 3, current_date - 18, 500, 'bit',    '00000000-0000-0000-0000-0000000000b1'::uuid),
  ('00000000-0000-0000-0000-0000000000d2', 'High Heels',    'PT', 8, 1, current_date - 29, 600, 'paybox', '00000000-0000-0000-0000-0000000000b2'),
  ('00000000-0000-0000-0000-0000000000d3', 'Girly Hip-Hop', 'PT', 4, 3, current_date - 11, 400, 'cash',   '00000000-0000-0000-0000-0000000000b2'),
  ('00000000-0000-0000-0000-0000000000d5', 'Lady Dance',    'BY', 8, 6, current_date - 9,  500, 'bank',   '00000000-0000-0000-0000-0000000000b1'),
  ('00000000-0000-0000-0000-0000000000d7', 'Lady Dance',    'BY', 4, 2, current_date - 28, 400, 'bit',    '00000000-0000-0000-0000-0000000000b1'),
  ('00000000-0000-0000-0000-0000000000d8', 'Girly Hip-Hop', 'PT', 8, 1, current_date - 28, 600, 'cash',   '00000000-0000-0000-0000-0000000000b2')
) v(student_id, style, hall_id, plan, lessons_left, starts_on, price, payment_method, business_id)
where not exists (select 1 from public.memberships);

-- Запрос заморозки от Даны (абонемент на 4)
insert into public.freeze_requests (membership_id, student_id, days, reason)
select m.id, m.student_id, 14, 'medical' from public.memberships m
where m.student_id = '00000000-0000-0000-0000-0000000000d3'
  and not exists (select 1 from public.freeze_requests);

-- Записи на ближайшие занятия (чтобы были цифры «записано») + пробное Кати
insert into public.bookings (session_id, student_id, is_trial)
select s.id, p.id, false
from public.class_sessions s
join public.profiles p on p.role = 'student' and p.home_hall_id = s.hall_id and p.id <> '00000000-0000-0000-0000-0000000000d6'
where s.date between current_date and current_date + 6
on conflict do nothing;

insert into public.bookings (session_id, student_id, is_trial)
select s.id, '00000000-0000-0000-0000-0000000000d6', true
from public.class_sessions s where s.hall_id = 'PT' and s.date > current_date
order by s.date, s.start_time limit 1
on conflict do nothing;
