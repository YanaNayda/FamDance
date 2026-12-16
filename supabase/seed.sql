-- Demo data for local development: 2 halls, 3 styles, price lists.
-- Teachers/students are created by signing in with Supabase test phone numbers,
-- then promoted here, e.g.: update profiles set role = 'teacher' where phone = '+972500000002';

insert into businesses (id, name) values
  ('00000000-0000-0000-0000-0000000000b1', 'FAM Bat Yam'),
  ('00000000-0000-0000-0000-0000000000b2', 'FAM Petah Tikva');

insert into halls (business_id, name, address, color) values
  ('00000000-0000-0000-0000-0000000000b1', 'Bat Yam', 'TODO: address', '#e07acf'),
  ('00000000-0000-0000-0000-0000000000b2', 'Petah Tikva', 'TODO: address', '#8e9bea');

insert into styles (name_en, name_ru, name_he) values
  ('High Heels', 'High Heels', 'היי הילס'),
  ('Girly Hip-Hop', 'Girly Hip-Hop', 'גירלי היפ הופ'),
  ('Lady Dance', 'Lady Dance', 'ליידי דאנס');

-- Prices are placeholders (agorot) — replace with the studio's real price lists.
insert into plan_types (name, lessons, price_list, price_agorot, second_style_price_agorot, freezable) values
  ('4 lessons',  4, 'veteran', 30000, 25000, true),
  ('8 lessons',  8, 'veteran', 50000, 42000, false),
  ('4 lessons',  4, 'new',     32000, 27000, true),
  ('8 lessons',  8, 'new',     54000, 45000, false),
  ('Trial',      1, 'new',      7000, null,  false);
