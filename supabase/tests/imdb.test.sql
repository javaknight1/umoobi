-- IMDb links: one per user, one user per IMDb page, verified only by staff.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);
truncate auth.users, public.people, public.waitlist_signups, public.shelves, public.jobs, public.webhook_events cascade;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'actor@umoobi.test'),
  ('00000000-0000-0000-0000-00000000000b', 'maker@umoobi.test'),
  ('00000000-0000-0000-0000-00000000000c', 'viewer@umoobi.test');
insert into public.people (id, slug, name, claimed_by) values
  ('00000000-0000-0000-0000-0000000000a1', 'actor', 'Actor', '00000000-0000-0000-0000-00000000000a');
insert into public.filmmaker_accounts (id, owner_id, display_name, slug) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-00000000000b', 'Maker', 'maker');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select lives_ok($$ select public.set_imdb_link('nm0000001') $$, 'someone with a claimed page connects IMDb');
select throws_ok($$ select public.set_imdb_link('tt0000001') $$, '23514', null, 'a film id is refused');
select throws_ok($$ select public.set_imdb_link('nm00000001') $$, '23514', null, 'a second spelling of an id is refused');
update public.imdb_links set status = 'verified';
select is((select status from public.imdb_links), 'pending', 'users cannot verify themselves');
reset role;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select throws_ok($$ select public.set_imdb_link('nm0000001') $$, '23505', null, 'an IMDb page belongs to one user');
select lives_ok($$ select public.set_imdb_link('nm0000002') $$, 'a filmmaker connects IMDb');
select is((select count(*)::int from public.imdb_links), 1, 'users see only their own link');
reset role;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select throws_ok($$ select public.set_imdb_link('nm0000003') $$, '42501', null, 'viewers without a page cannot connect');
reset role;

update public.imdb_links set status = 'verified', verified_at = now() where imdb_id = 'nm0000001';
set local role anon;
select results_eq($$ select * from public.imdb_for_person('00000000-0000-0000-0000-0000000000a1') $$,
  $$ values ('nm0000001', true) $$, 'visitors see a verified link');
select is_empty($$ select * from public.imdb_for_account('00000000-0000-0000-0000-0000000000b1') $$,
  'an unapproved filmmaker''s link stays private');
reset role;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.set_imdb_link('nm0000009');
select is((select status from public.imdb_links), 'pending', 'changing the page drops the verification');
select public.set_imdb_link(null);
select is((select count(*)::int from public.imdb_links), 0, 'a link can be removed');
reset role;

select * from finish();
rollback;
