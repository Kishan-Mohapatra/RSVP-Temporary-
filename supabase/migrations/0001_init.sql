-- Megha & Kishan wedding RSVP — base schema.
-- Every table is closed to the anon and authenticated browser roles. The server
-- reaches them with the Supabase secret key, which bypasses RLS, so each route
-- and this file's functions still have to check guest and admin scope.

create type public.relationship as enum ('friend', 'relative', 'other');
create type public.invite_side as enum ('bride', 'groom', 'mutual');
create type public.response_status as enum ('accepted', 'declined');

create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  timezone text not null default 'Asia/Kolkata',
  venue text,
  location text,
  maps_url text,
  description text,
  approved_schedule jsonb not null default '[]'::jsonb,
  published boolean not null default false,
  sort_order integer not null default 0,
  constraint events_window check (ends_at > starts_at)
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  external_id text not null unique,
  token_hash text not null unique,
  display_name text not null,
  relationship public.relationship not null default 'other',
  subgroup text,
  side public.invite_side,
  active boolean not null default true,
  deadline_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per event this invitation may see. No row means the event must never
-- appear in any payload, page, map or calendar export for this guest.
create table public.invitation_events (
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete restrict,
  allowed_count integer not null default 1 check (allowed_count >= 1),
  primary key (invitation_id, event_id)
);

create table public.guest_sessions (
  id uuid primary key default gen_random_uuid(),
  session_hash text not null unique,
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz
);
create index guest_sessions_invitation on public.guest_sessions (invitation_id);

create table public.rsvp_submissions (
  invitation_id uuid primary key references public.invitations (id) on delete cascade,
  name text not null,
  -- Null for a decline: a guest who cannot come is not asked for contact data.
  whatsapp_e164 text,
  calendar_email text,
  calendar_opt_in boolean not null default false,
  arrival_date date,
  departure_date date,
  version integer not null default 1,
  consent_at timestamptz,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint travel_order check (
    arrival_date is null or departure_date is null or departure_date >= arrival_date
  )
);

-- No row means pending. That is different from a declined row.
create table public.event_responses (
  invitation_id uuid not null,
  event_id uuid not null,
  status public.response_status not null,
  attendee_count integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (invitation_id, event_id),
  foreign key (invitation_id, event_id)
    references public.invitation_events (invitation_id, event_id) on delete cascade,
  -- A direct reference as well, so the event can be read back in one query.
  foreign key (event_id) references public.events (id) on delete restrict,
  constraint count_matches_status check (
    (status = 'accepted' and attendee_count >= 1)
    or (status = 'declined' and attendee_count = 0)
  )
);

create table public.submission_requests (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  idempotency_key text not null,
  fingerprint text not null,
  version integer not null,
  created_at timestamptz not null default now(),
  unique (invitation_id, idempotency_key)
);

-- Keyed on email so the owner can add an organiser before that person has ever
-- signed in. The Google subject is recorded on first successful login.
create table public.admin_users (
  email text primary key,
  subject uuid unique,
  role text not null default 'organiser',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.admin_audit (
  id bigserial primary key,
  actor text,
  action text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.events enable row level security;
alter table public.invitations enable row level security;
alter table public.invitation_events enable row level security;
alter table public.guest_sessions enable row level security;
alter table public.rsvp_submissions enable row level security;
alter table public.event_responses enable row level security;
alter table public.submission_requests enable row level security;
alter table public.admin_users enable row level security;
alter table public.admin_audit enable row level security;

-- No policies are defined, so anon and authenticated can read and write nothing.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
