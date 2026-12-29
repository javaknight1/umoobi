-- Connect IMDb (D70): one self-reported IMDb person page per Umoobi user, shown on their
-- cast/crew page and filmmaker page. IMDb has no sign-in for other sites, so staff verify it.
create table public.imdb_links (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- Zero-padded to 7 digits; longer ids never start with 0, so one page has one spelling.
  imdb_id text not null unique check (imdb_id ~ '^nm([0-9]{7}|[1-9][0-9]{7,9})$'),
  status text not null default 'pending' check (status in ('pending', 'verified')),
  created_at timestamptz not null default now(),
  verified_at timestamptz
);
alter table public.imdb_links enable row level security;
-- No write policies: users go through set_imdb_link, staff through the service role.
create policy "own or staff read" on public.imdb_links for select
  using (user_id = auth.uid() or public.has_role('staff'));

-- Connects, changes or (null) removes the signed-in user's IMDb page. A changed page is unverified again.
create function public.set_imdb_link(p_imdb_id text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first' using errcode = 'insufficient_privilege';
  end if;
  if p_imdb_id is null then
    delete from public.imdb_links where user_id = auth.uid();
    return;
  end if;
  if not exists (select 1 from public.people where claimed_by = auth.uid())
     and not exists (select 1 from public.filmmaker_accounts where owner_id = auth.uid()) then
    raise exception 'Claim a page or apply as a filmmaker first' using errcode = 'insufficient_privilege';
  end if;
  insert into public.imdb_links (user_id, imdb_id) values (auth.uid(), p_imdb_id)
  on conflict (user_id) do update
    set imdb_id = excluded.imdb_id, status = 'pending', created_at = now(), verified_at = null
    where public.imdb_links.imdb_id <> excluded.imdb_id;
end $$;

-- Public reads, by page, so user ids aren't exposed.
create function public.imdb_for_person(p_person uuid) returns table (imdb_id text, verified boolean)
language sql stable security definer set search_path = '' as $$
  select l.imdb_id, l.status = 'verified'
  from public.imdb_links l join public.people p on p.claimed_by = l.user_id
  where p.id = p_person;
$$;

create function public.imdb_for_account(p_account uuid) returns table (imdb_id text, verified boolean)
language sql stable security definer set search_path = '' as $$
  select l.imdb_id, l.status = 'verified'
  from public.imdb_links l join public.filmmaker_accounts a on a.owner_id = l.user_id
  where a.id = p_account and a.status = 'approved';
$$;

revoke execute on function public.set_imdb_link(text) from public, anon;
grant execute on function public.set_imdb_link(text) to authenticated;
grant execute on function public.imdb_for_person(uuid), public.imdb_for_account(uuid) to anon, authenticated;
