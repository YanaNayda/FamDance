-- Sign-in: SMS code (primary) + email & password as a backup, with password recovery by email.
-- Registration: first name, last name, email and birth date are all required (spec 7.1).
-- Mirrors packages/rules/src/validation.ts.

create or replace function public.complete_registration(
  p_first_name text, p_last_name text, p_email text, p_birth_date date, p_language text, p_accept_waiver boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_today date := public.local_date(public.app_now());
  v_email text := lower(trim(coalesce(p_email, '')));
begin
  if auth.uid() is null then raise exception 'AUTH:not_authenticated'; end if;
  if coalesce(trim(p_first_name), '') = '' or coalesce(trim(p_last_name), '') = '' then
    raise exception 'REGISTRATION:name_required';
  end if;
  if length(trim(p_first_name)) > 60 or length(trim(p_last_name)) > 60 then
    raise exception 'REGISTRATION:name_too_long';
  end if;
  if v_email = '' then raise exception 'REGISTRATION:email_required'; end if;
  if v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' or length(v_email) > 254 then
    raise exception 'REGISTRATION:email_invalid';
  end if;
  if p_birth_date is null then raise exception 'REGISTRATION:birth_date_required'; end if;
  if p_birth_date < date '1900-01-01' then raise exception 'REGISTRATION:birth_date_invalid'; end if;
  if p_birth_date > v_today then raise exception 'REGISTRATION:birth_date_future'; end if;
  if p_birth_date > (v_today - interval '5 years')::date then raise exception 'REGISTRATION:birth_date_too_young'; end if;
  if p_language is not null and p_language not in ('en', 'ru') then raise exception 'REGISTRATION:language_invalid'; end if;
  if not coalesce(p_accept_waiver, false) then raise exception 'REGISTRATION:waiver_required'; end if;

  update public.profiles
     set first_name = trim(p_first_name), last_name = trim(p_last_name),
         email = v_email, birth_date = p_birth_date,
         language = coalesce(p_language, language),
         waiver_accepted_at = coalesce(waiver_accepted_at, public.app_now())
   where id = auth.uid();
end $$;

-- When a sign-in email is confirmed (backup sign-in or a change), the profile shows the same address.
create function public.sync_profile_email() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email is not null and new.email is distinct from old.email then
    update public.profiles set email = new.email where id = new.id;
  end if;
  return new;
end $$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.sync_profile_email();

revoke execute on function public.sync_profile_email() from public, anon, authenticated;
