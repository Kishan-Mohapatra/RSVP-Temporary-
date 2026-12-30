-- A partial unique index cannot be named by "on conflict (whatsapp_e164)",
-- which is the only form PostgREST can send, so every upsert failed. A plain
-- unique constraint works instead: Postgres counts NULLs as distinct, so the
-- declines that carry no number still accumulate freely.
drop index if exists public.public_rsvps_whatsapp;

alter table public.public_rsvps
  add constraint public_rsvps_whatsapp_key unique (whatsapp_e164);
