-- The organisers answer their own invitation while checking it, so their
-- numbers are listed here and the responses they leave are marked. The numbers
-- themselves are inserted straight into the database, never committed, because
-- this repository is public.
create table public.test_numbers (
  phone_e164 text primary key,
  note text,
  created_at timestamptz not null default now()
);

alter table public.test_numbers enable row level security;
revoke all on public.test_numbers from anon, authenticated;

alter table public.public_rsvps
  add column is_test boolean not null default false;

create index public_rsvps_real on public.public_rsvps (is_test) where not is_test;
