-- Alpha tier (D71): filmmaker accounts created during the alpha and closed beta can have one
-- film in total (any length, any year), so the whole site fits a free video plan. Trailers,
-- clips and subtitles belong to that film and don't count. Rejected films don't count.
-- New accounts get public.signup_tier(). At public launch, change it to 'new' in a migration.

alter table public.filmmaker_accounts drop constraint filmmaker_accounts_tier_check;
alter table public.filmmaker_accounts
  add constraint filmmaker_accounts_tier_check check (tier in ('alpha', 'new', 'established'));

create function public.signup_tier() returns text
language sql immutable set search_path = '' as $$ select 'alpha' $$;

alter table public.filmmaker_accounts alter column tier set default public.signup_tier();

drop policy "create own account" on public.filmmaker_accounts;
create policy "create own account" on public.filmmaker_accounts for insert
  with check (owner_id = auth.uid() and status = 'applying' and tier = public.signup_tier() and fee_bps = 1000
              and vetting_score is null and stripe_account_id is null and payouts_enabled = false);

-- Alpha: 1 film in total. The UI reads it per kind, so both kinds report 1.
create or replace function public.cap_for(tier text, kind text) returns int
language sql immutable as $$
  select case
    when tier = 'alpha' then 1
    when tier = 'established' and kind = 'feature' then 12
    when tier = 'established' then null
    when kind = 'feature' then 3
    else 12
  end;
$$;

-- Films an account has that count toward a lifetime cap (alpha).
create function public.films_total(a uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.films f where f.account_id = a and f.status not in ('rejected');
$$;
revoke execute on function public.films_total(uuid) from public, anon, authenticated;

create function public.my_films_total(a uuid) returns int
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (public.is_account_member(a) or public.has_role('staff')) then
    raise exception 'Not allowed' using errcode = 'insufficient_privilege';
  end if;
  return public.films_total(a);
end $$;
revoke execute on function public.my_films_total(uuid) from public, anon;

create or replace function public.check_film_cap() returns trigger
language plpgsql set search_path = '' as $$
declare
  t text;
  k text := public.film_kind(new.runtime_seconds);
  yr int := case when tg_op = 'INSERT' then extract(year from now())::int else new.cap_year end;
  cap int;
  used int;
begin
  select tier into t from public.filmmaker_accounts where id = new.account_id;
  if t = 'alpha' then
    -- A film that exists already counts; changing its runtime can't break a total cap.
    if tg_op = 'UPDATE' then
      return new;
    end if;
    select count(*) into used from public.films f
    where f.account_id = new.account_id and f.status not in ('rejected') and f.id <> new.id;
    if used >= 1 then
      raise exception 'Upload limit reached: 1 film in total on the alpha tier'
        using errcode = 'check_violation';
    end if;
    return new;
  end if;
  if tg_op = 'UPDATE' and public.film_kind(old.runtime_seconds) = k then
    return new;
  end if;
  cap := public.cap_for(t, k);
  if cap is null then
    return new;
  end if;
  select count(*) into used from public.films f
  where f.account_id = new.account_id and f.cap_year = yr
    and public.film_kind(f.runtime_seconds) = k and f.status not in ('rejected') and f.id <> new.id;
  if used >= cap then
    raise exception 'Yearly limit reached: % % per year on the % tier', cap, k || 's', t
      using errcode = 'check_violation';
  end if;
  return new;
end $$;
