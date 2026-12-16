-- Demo data for local development. Names and addresses are placeholders until the studio confirms them.
-- Users (admin, teachers) and weekly classes are created by scripts/seed-demo.mjs, which uses the Auth API.

insert into public.businesses (id, name) values
  ('00000000-0000-4000-a000-000000000001', 'Business A (placeholder)'),
  ('00000000-0000-4000-a000-000000000002', 'Business B (placeholder)');

insert into public.halls (id, name, address, business_id) values
  ('00000000-0000-4000-b000-000000000001', 'Bat Yam', 'Address to be confirmed, Bat Yam', '00000000-0000-4000-a000-000000000001'),
  ('00000000-0000-4000-b000-000000000002', 'Petah Tikva', 'Address to be confirmed, Petah Tikva', '00000000-0000-4000-a000-000000000002');

insert into public.styles (id, name) values
  ('00000000-0000-4000-c000-000000000001', 'Heels'),
  ('00000000-0000-4000-c000-000000000002', 'Jazz Funk'),
  ('00000000-0000-4000-c000-000000000003', 'Stretching');

-- Price lists from the questionnaire (section 3).
insert into public.plan_types (id, name, lessons, tier, price, freezable) values
  ('00000000-0000-4000-d000-000000000001', '8 lessons (new)', 8, 'new', 600, false),
  ('00000000-0000-4000-d000-000000000002', '4 lessons (new)', 4, 'new', 400, true),
  ('00000000-0000-4000-d000-000000000003', '8 lessons (veteran)', 8, 'veteran', 500, false),
  ('00000000-0000-4000-d000-000000000004', '4 lessons (veteran)', 4, 'veteran', 350, true);

insert into public.second_style_prices (tier, first_lessons, second_lessons, price) values
  ('new', 8, 8, 450), ('new', 8, 4, 250), ('new', 4, 4, 300),
  ('veteran', 8, 8, 400), ('veteran', 8, 4, 260), ('veteran', 4, 4, 280);

-- Demo staff phones (test OTP code 123456, see config.jsonc).
insert into public.staff_invites (phone, role, first_name, last_name) values
  ('972500000001', 'admin', 'Studio', 'Admin'),
  ('972500000002', 'teacher', 'Anna', 'Teacher'),
  ('972500000006', 'teacher', 'Maria', 'Teacher');
