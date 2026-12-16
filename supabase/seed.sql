-- Справочники FAM Dance Studio. Запускать ПОСЛЕ трёх файлов из supabase/migrations (по порядку).
-- Цены и правила — из анкеты студии (spec). Можно запускать повторно.

insert into public.businesses (id, name) values
  ('00000000-0000-4000-a000-000000000001', 'Бизнес 1'),
  ('00000000-0000-4000-a000-000000000002', 'Бизнес 2')
on conflict (id) do nothing;

insert into public.halls (id, name, name_ru, name_he, address, business_id, color) values
  ('00000000-0000-4000-b000-000000000001', 'Bat Yam', 'Бат-Ям', 'בת ים', '', '00000000-0000-4000-a000-000000000001', '#E07ACF'),
  ('00000000-0000-4000-b000-000000000002', 'Petah Tikva', 'Петах-Тиква', 'פתח תקווה', '', '00000000-0000-4000-a000-000000000002', '#8E9BEA')
on conflict (id) do nothing;

insert into public.styles (id, name) values
  ('00000000-0000-4000-c000-000000000001', 'High Heels'),
  ('00000000-0000-4000-c000-000000000002', 'Lady Dance'),
  ('00000000-0000-4000-c000-000000000003', 'Girly Hip-Hop'),
  ('00000000-0000-4000-c000-000000000004', 'Stretching')
on conflict (id) do nothing;

insert into public.plan_types (id, name, lessons, tier, price, freezable) values
  ('00000000-0000-4000-d000-000000000001', '8 lessons (new)', 8, 'new', 600, false),
  ('00000000-0000-4000-d000-000000000002', '4 lessons (new)', 4, 'new', 400, true),
  ('00000000-0000-4000-d000-000000000003', '8 lessons (veteran)', 8, 'veteran', 500, false),
  ('00000000-0000-4000-d000-000000000004', '4 lessons (veteran)', 4, 'veteran', 350, true)
on conflict (id) do nothing;

insert into public.second_style_prices (tier, first_lessons, second_lessons, price) values
  ('new', 8, 8, 450), ('new', 8, 4, 250), ('new', 4, 4, 300),
  ('veteran', 8, 8, 400), ('veteran', 8, 4, 260), ('veteran', 4, 4, 280)
on conflict do nothing;

update public.studio_settings set studio_name = 'FAM Dance Studio',
  rules = '{"membershipDays":31,"activationMaxDays":7,"cancelBeforeHours":24,"bookingClosesHours":2,"bonusStreak":8,"freezeMaxDays":14,"studioCancelBonusLessons":1,"studioCancelExtendDays":7,"defaultCapacity":12,"teacherReplacementCounts":true,"unmarkedBookingIsCharged":true,"trialOncePerStudent":true,"allowPrepurchase":true,"refundsAllowed":false}',
  prices = '{"veteran8":500,"veteran4":350,"veteranSecond88":400,"veteranSecond84":260,"veteranSecond44":280,"new8":600,"new4":400,"newSecond88":450,"newSecond84":250,"newSecond44":300,"trial":70,"single":100}'
where id = 1;
