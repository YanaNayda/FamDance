-- Аккаунт Яны (администратор) по номеру телефона. Вход — кодом из SMS или тестовым кодом
-- (Authentication → Sign In / Providers → Phone → Test Phone Numbers). Админ видит и разделы преподавателя/ученицы.
insert into auth.users (id, instance_id, aud, role, phone, phone_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data, confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, phone_change, phone_change_token, reauthentication_token)
select '00000000-0000-4000-a100-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  '972539525562', now(), now(), now(), '{"provider":"phone","providers":["phone"]}', '{}', '', '', '', '', '', '', '', ''
where not exists (select 1 from auth.users where phone = '972539525562');

insert into auth.identities (id, user_id, provider_id, provider, identity_data, created_at, updated_at, last_sign_in_at)
select gen_random_uuid(), u.id, u.id::text, 'phone',
  jsonb_build_object('sub', u.id::text, 'phone', u.phone, 'phone_verified', true), now(), now(), now()
from auth.users u
where u.phone = '972539525562' and not exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'phone');

update public.profiles set role = 'admin', first_name = 'Яна', last_name = null, language = 'ru',
  waiver_accepted_at = coalesce(waiver_accepted_at, now())
where phone = '972539525562';

select id, role, first_name, phone from public.profiles where phone = '972539525562';
