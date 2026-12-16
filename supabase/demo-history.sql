-- ДЕМО: прошедшие 2 недели — занятия с отмеченной посещаемостью (для отчётов и журнала учениц).
-- Запускать ПОСЛЕ demo-students-more.sql. Можно запускать повторно.

-- Прошедшие занятия по недельному шаблону
insert into public.class_sessions (template_id, style_id, hall_id, teacher_id, starts_at, duration_min, capacity)
select t.id, t.style_id, t.hall_id, t.teacher_id, (d::date + t.start_time) at time zone 'Asia/Jerusalem', t.duration_min, t.capacity
from public.class_templates t
cross join generate_series(current_date - 14, current_date - 1, interval '1 day') d
where extract(dow from d) = t.weekday
on conflict (template_id, session_date) do nothing;

-- Ученицы с подходящим абонементом ходили на эти занятия: большинство пришли, кто-то нет
with picks as (
  select s.id as sub_id, s.student_id, cs.id as session_id, cs.capacity,
         row_number() over (partition by cs.id order by s.student_id) as n,
         row_number() over (partition by s.id order by cs.starts_at desc) as k
  from public.subscriptions s
  join public.class_sessions cs on cs.style_id = s.style_id and cs.hall_id = s.hall_id
  where cs.starts_at < now() and cs.starts_at > s.purchased_at
), b as (
  insert into public.bookings (session_id, student_id, subscription_id, booked_at, attendance, marked_at)
  select session_id, student_id, sub_id, now() - interval '20 days',
         case when (hashtext(session_id::text || student_id::text) % 7) = 0 then 'absent'::public.attendance_mark else 'attended' end,
         now()
  from picks
  where n <= capacity - 2 and k <= 3
    and not exists (select 1 from public.bookings x where x.session_id = picks.session_id and x.student_id = picks.student_id)
  returning id, student_id, subscription_id
)
insert into public.credit_ledger (subscription_id, student_id, delta, kind, booking_id)
select subscription_id, student_id, -1, 'booking', id from b;

-- Не уводим баланс в минус: если занятий не хватило, убираем самые старые демо-визиты
with neg as (select id from public.subscriptions where public.sub_balance(id) < 0),
over as (
  select b.id from public.bookings b join public.class_sessions cs on cs.id = b.session_id
  where b.subscription_id in (select id from neg) and cs.starts_at < now()
),
d1 as (delete from public.credit_ledger where booking_id in (select id from over))
delete from public.bookings where id in (select id from over);
