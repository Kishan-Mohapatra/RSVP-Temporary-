-- The invitation moved from one private link per guest to a single public URL
-- shared over WhatsApp. Two things follow: anybody may answer, so responses no
-- longer hang off an invitation row, and the Haldi is revealed only to guests
-- who name themselves and match the family's list.

-- Who may see the Haldi. Matched on a normalised name plus the relationship,
-- so "  Asha  RAO " and "asha rao" are the same person.
create table public.haldi_guests (
  id bigserial primary key,
  display_name text not null,
  name_key text not null,
  relationship text not null,
  note text,
  created_at timestamptz not null default now(),
  unique (name_key, relationship)
);

-- A public RSVP. One row per WhatsApp number, so a guest who answers twice
-- corrects their earlier answer instead of being counted again. A decline has
-- no number to key on, so those rows simply accumulate.
create table public.public_rsvps (
  id bigserial primary key,
  name text not null,
  name_key text not null,
  relationship text not null,
  whatsapp_e164 text,
  attending boolean not null,
  wedding_count integer not null default 0,
  haldi_invited boolean not null default false,
  haldi_attending boolean,
  haldi_count integer not null default 0,
  calendar_email text,
  calendar_opt_in boolean not null default false,
  arrival_date date,
  departure_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint public_rsvps_wedding_count check (wedding_count between 0 and 20),
  constraint public_rsvps_haldi_count check (haldi_count between 0 and 20),
  constraint public_rsvps_contact check (not attending or whatsapp_e164 is not null)
);

-- Only numbers are unique. Declines carry no number and may repeat.
create unique index public_rsvps_whatsapp
  on public.public_rsvps (whatsapp_e164)
  where whatsapp_e164 is not null;

create index haldi_guests_name_key on public.haldi_guests (name_key);

alter table public.haldi_guests enable row level security;
alter table public.public_rsvps enable row level security;

revoke all on public.haldi_guests from anon, authenticated;
revoke all on public.public_rsvps from anon, authenticated;

-- The Haldi is no longer a published event: nothing may render it from the
-- public page. It is served only to a guest the lookup has matched.
update public.events set published = false where slug = 'haldi';
