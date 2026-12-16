-- Ещё 40 демо-учениц (в студии их много): у каждой абонемент на свой стиль и зал и 1–2 записи.
-- Запускать ПОСЛЕ demo-people.sql. Можно запускать повторно.
insert into auth.users (id, instance_id, aud, role, phone, phone_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data, confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, phone_change, phone_change_token, reauthentication_token)
select ('00000000-0000-4000-f100-' || lpad(i::text, 12, '0'))::uuid, '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', '97251' || lpad(i::text, 7, '0'), now(), now(), now(),
  '{"provider":"phone","providers":["phone"]}', '{}', '', '', '', '', '', '', '', ''
from generate_series(1, 40) i
where not exists (select 1 from auth.users u where u.id = ('00000000-0000-4000-f100-' || lpad(i::text, 12, '0'))::uuid);

update public.profiles p set
  first_name = (array['Alina','Eva','Inna','Katya','Lena','Mika','Noy','Olga','Sasha','Tamar','Yulia','Liat','Gal','Rina','Vika','Shani','Adi','Polina','Hila','Masha'])[1 + (n % 20)],
  last_name  = (array['Levi','Cohen','Ivanova','Petrova','Mizrahi','Smirnova','Peretz','Kuznetsova','Biton','Orlova'])[1 + (n % 10)],
  is_veteran = n % 3 = 0, birth_date = '1996-03-10', waiver_accepted_at = coalesce(p.waiver_accepted_at, now()), language = 'ru'
from (select i as n, ('00000000-0000-4000-f100-' || lpad(i::text, 12, '0'))::uuid as id from generate_series(1, 40) i) x
where p.id = x.id;

with g as (
  select i, ('00000000-0000-4000-f100-' || lpad(i::text, 12, '0'))::uuid as student,
         ('00000000-0000-4000-9100-' || lpad(i::text, 12, '0'))::uuid as sub,
         (array['High Heels','Lady Dance','Girly Hip-Hop','High Heels','Stretching'])[1 + (i % 5)] as style,
         (array['Bat Yam','Petah Tikva','Petah Tikva','Bat Yam','Bat Yam'])[1 + (i % 5)] as hall,
         case when i % 4 = 0 then 4 else 8 end as lessons
  from generate_series(1, 40) i
), ins as (
  insert into public.subscriptions (id, student_id, style_id, hall_id, lessons, price_paid, payment_method, source, note, purchased_at)
  select g.sub, g.student, s.id, h.id, g.lessons, case when g.lessons = 8 then 600 else 400 end,
         (array['cash','bit','paybox','bank'])[1 + (g.i % 4)], 'manual', 'demo', now() - make_interval(days => g.i % 25)
  from g join public.styles s on s.name = g.style join public.halls h on h.name = g.hall
  on conflict (id) do nothing
  returning id, student_id, lessons
)
insert into public.credit_ledger (subscription_id, student_id, delta, kind, reason)
select id, student_id, lessons, 'purchase', 'demo' from ins;

with picks as (
  select s.id as sub_id, s.student_id, cs.id as session_id, cs.capacity,
         row_number() over (partition by s.id order by cs.starts_at) as n
  from public.subscriptions s
  join public.class_sessions cs on cs.style_id = s.style_id and cs.hall_id = s.hall_id
  where s.note = 'demo' and cs.starts_at > now() and cs.status = 'scheduled'
), b as (
  insert into public.bookings (session_id, student_id, subscription_id)
  select session_id, student_id, sub_id from picks
  where n <= 2
    and not exists (select 1 from public.bookings x where x.session_id = picks.session_id and x.student_id = picks.student_id)
    and (select count(*) from public.bookings x where x.session_id = picks.session_id and x.status = 'booked') < picks.capacity
  returning id, student_id, subscription_id
)
insert into public.credit_ledger (subscription_id, student_id, delta, kind, booking_id)
select subscription_id, student_id, -1, 'booking', id from b;

-- Не больше мест, чем в зале: лишние записи (и их списание) убираем
with ranked as (
  select b.id, row_number() over (partition by b.session_id order by b.booked_at, b.id) n, cs.capacity
  from public.bookings b join public.class_sessions cs on cs.id = b.session_id where b.status = 'booked'
), extra as (select id from ranked where n > capacity),
d1 as (delete from public.credit_ledger where booking_id in (select id from extra))
delete from public.bookings where id in (select id from extra);
