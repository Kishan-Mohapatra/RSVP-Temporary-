-- One transaction per RSVP. It locks the invitation row, so two devices editing
-- the same invitation are serialised rather than racing.
create or replace function public.rsvp_submit (
  p_invitation uuid,
  p_expected_version integer,
  p_idempotency_key text,
  p_fingerprint text,
  p_name text,
  p_whatsapp text,
  p_calendar_email text,
  p_calendar_opt_in boolean,
  p_arrival date,
  p_departure date,
  p_responses jsonb
) returns jsonb
language plpgsql
security invoker
set search_path = public, pg_catalog
as $fn$
declare
  v_invitation public.invitations%rowtype;
  v_request public.submission_requests%rowtype;
  v_current integer;
  v_next integer;
  v_answer jsonb;
  v_event uuid;
  v_allowed integer;
  v_count integer;
  v_accepted boolean := false;
  v_permitted integer;
begin
  select * into v_invitation from public.invitations
    where id = p_invitation for update;
  if not found or not v_invitation.active then
    raise exception 'invitation_unavailable' using errcode = 'P0002';
  end if;
  if v_invitation.deadline_at is not null and now() > v_invitation.deadline_at then
    raise exception 'rsvp_closed' using errcode = 'P0003';
  end if;

  -- A repeat of the same request returns the original receipt. A different
  -- payload under a used key is a client bug, not a new version.
  select * into v_request from public.submission_requests
    where invitation_id = p_invitation and idempotency_key = p_idempotency_key;
  if found then
    if v_request.fingerprint is distinct from p_fingerprint then
      raise exception 'idempotency_conflict' using errcode = 'P0004';
    end if;
    return jsonb_build_object(
      'saved', true, 'version', v_request.version, 'replayed', true
    );
  end if;

  select version into v_current from public.rsvp_submissions
    where invitation_id = p_invitation;
  v_current := coalesce(v_current, 0);
  if v_current <> p_expected_version then
    raise exception 'stale_version' using errcode = 'P0005';
  end if;
  v_next := v_current + 1;

  for v_answer in
    select value from jsonb_array_elements(p_responses)
  loop
    select id into v_event from public.events where slug = v_answer ->> 'event';
    if v_event is null then
      raise exception 'event_not_permitted' using errcode = 'P0006';
    end if;
    select allowed_count into v_allowed from public.invitation_events
      where invitation_id = p_invitation and event_id = v_event;
    if v_allowed is null then
      raise exception 'event_not_permitted' using errcode = 'P0006';
    end if;
    if (v_answer ->> 'status') = 'accepted' then
      v_accepted := true;
      v_count := (v_answer ->> 'attendeeCount')::integer;
      if v_count < 1 or v_count > v_allowed then
        raise exception 'count_out_of_range' using errcode = 'P0007';
      end if;
    end if;
  end loop;

  select count(*) into v_permitted from public.invitation_events
    where invitation_id = p_invitation;
  if v_permitted <> jsonb_array_length(p_responses) then
    raise exception 'incomplete_answers' using errcode = 'P0008';
  end if;

  if v_accepted and (p_name is null or btrim(p_name) = '' or p_whatsapp is null) then
    raise exception 'contact_required' using errcode = 'P0009';
  end if;

  insert into public.rsvp_submissions as s (
    invitation_id, name, whatsapp_e164, calendar_email, calendar_opt_in,
    arrival_date, departure_date, version, consent_at, submitted_at, updated_at
  )
  values (
    p_invitation,
    btrim(coalesce(p_name, v_invitation.display_name)),
    case when v_accepted then p_whatsapp end,
    case when v_accepted then nullif(btrim(coalesce(p_calendar_email, '')), '') end,
    v_accepted and coalesce(p_calendar_opt_in, false),
    case when v_accepted then p_arrival end,
    case when v_accepted then p_departure end,
    v_next,
    case when v_accepted and coalesce(p_calendar_opt_in, false) then now() end,
    now(), now()
  )
  on conflict (invitation_id) do update set
    name = excluded.name,
    whatsapp_e164 = excluded.whatsapp_e164,
    calendar_email = excluded.calendar_email,
    calendar_opt_in = excluded.calendar_opt_in,
    arrival_date = excluded.arrival_date,
    departure_date = excluded.departure_date,
    version = excluded.version,
    consent_at = case
      when excluded.calendar_opt_in then coalesce(s.consent_at, now())
    end,
    updated_at = now();

  delete from public.event_responses where invitation_id = p_invitation;
  insert into public.event_responses (invitation_id, event_id, status, attendee_count)
  select
    p_invitation,
    e.id,
    (x ->> 'status')::public.response_status,
    case when (x ->> 'status') = 'accepted'
      then (x ->> 'attendeeCount')::integer else 0 end
  from jsonb_array_elements(p_responses) x
  join public.events e on e.slug = x ->> 'event';

  insert into public.submission_requests
    (invitation_id, idempotency_key, fingerprint, version)
  values (p_invitation, p_idempotency_key, p_fingerprint, v_next);

  update public.invitations set updated_at = now() where id = p_invitation;

  return jsonb_build_object('saved', true, 'version', v_next, 'replayed', false);
end;
$fn$;

revoke all on function public.rsvp_submit (
  uuid, integer, text, text, text, text, text, boolean, date, date, jsonb
) from public, anon, authenticated;

grant execute on function public.rsvp_submit (
  uuid, integer, text, text, text, text, text, boolean, date, date, jsonb
) to service_role;
