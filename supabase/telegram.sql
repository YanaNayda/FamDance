-- Уведомления в Telegram-группы студии. Запускать ПОСЛЕ schema.sql. Можно запускать повторно.
--
-- Как это работает:
--  админ меняет занятие (отмена / перенос / замена тренера) или пишет сообщение ученицам
--  → строка меняется в базе → триггер сам отправляет сообщение в группу зала через Telegram Bot API.
-- Токен бота хранится в Supabase Vault (зашифрован), в приложении его нет.
-- Отправка асинхронная (pg_net): занятие сохраняется сразу, даже если Telegram недоступен.

create extension if not exists pg_net with schema extensions;

-- Куда писать: группа на каждый зал, плюс общая группа студии (если у зала своей нет)
alter table public.halls add column if not exists telegram_chat_id text;
alter table public.studio_settings add column if not exists telegram_chat_id text;

-- Переключатель «Отправить уведомление» на экране изменения занятия
alter table public.class_sessions add column if not exists notify_students boolean not null default true;

-- Отправить одно сообщение. Доступно только базе (не вызывается из приложения напрямую).
create or replace function public.telegram_send(chat text, msg text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  token text;
begin
  if chat is null or chat = '' then return; end if;
  select decrypted_secret into token from vault.decrypted_secrets where name = 'telegram_bot_token' limit 1;
  if token is null then
    raise warning 'telegram_bot_token не найден в Vault — сообщение не отправлено';
    return;
  end if;
  perform net.http_post(
    url := 'https://api.telegram.org/bot' || token || '/sendMessage',
    body := jsonb_build_object('chat_id', chat, 'text', msg, 'parse_mode', 'HTML'),
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
end $$;
revoke all on function public.telegram_send(text, text) from public, anon, authenticated;

-- Чат для зала: свой или общий студийный
create or replace function public.telegram_chat_for_hall(hall text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(h.telegram_chat_id, ''), (select nullif(telegram_chat_id, '') from public.studio_settings where id = 1))
  from public.halls h where h.id = hall
$$;

create or replace function public.teacher_name(pid uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(full_name, ''), '—') from public.profiles where id = pid
$$;

-- Отмена / перенос / замена тренера → сообщение в группу зала
create or replace function public.on_session_changed() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  hall_name text;
  cls text;
  msg text;
  days text[] := array['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
begin
  if not new.notify_students then return new; end if;

  select name_ru into hall_name from public.halls where id = new.hall_id;
  cls := '<b>' || new.style || '</b> · ' || coalesce(hall_name, new.hall_id) || E'\n'
      || days[extract(dow from new.date)::int + 1] || ' ' || to_char(new.date, 'DD.MM') || ' · ' || to_char(new.start_time, 'HH24:MI');

  if new.status = 'cancelled' and old.status is distinct from 'cancelled' then
    msg := '❌ <b>Занятие отменено</b>' || E'\n' || cls || E'\n\n' || 'Занятие вернётся на баланс абонемента, срок продлится.';
  elsif new.status = 'moved' and old.status is distinct from 'moved' then
    msg := '🔁 <b>Занятие переносится</b>' || E'\n' || cls || E'\n\n' || 'Новое время сообщим отдельно.';
  elsif new.teacher_id is distinct from old.teacher_id then
    msg := '👩‍🏫 <b>Замена преподавателя</b>' || E'\n' || cls || E'\n\n'
        || 'Ведёт: <b>' || public.teacher_name(new.teacher_id) || '</b>'
        || case when old.teacher_id is not null then ' (вместо ' || public.teacher_name(old.teacher_id) || ')' else '' end;
  end if;

  if msg is not null then
    perform public.telegram_send(public.telegram_chat_for_hall(new.hall_id), msg);
  end if;
  return new;
end $$;

drop trigger if exists session_changed_telegram on public.class_sessions;
create trigger session_changed_telegram after update on public.class_sessions
  for each row execute function public.on_session_changed();

-- «Сообщение ученицам» из админки → в группу зала или во все группы
create or replace function public.on_announcement() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  chat text;
begin
  for chat in
    select distinct public.telegram_chat_for_hall(h.id) from public.halls h
    where new.audience = 'all' or h.id = new.audience
  loop
    perform public.telegram_send(chat, '📣 ' || new.body);
  end loop;
  return new;
end $$;

drop trigger if exists announcement_telegram on public.announcements;
create trigger announcement_telegram after insert on public.announcements
  for each row execute function public.on_announcement();
