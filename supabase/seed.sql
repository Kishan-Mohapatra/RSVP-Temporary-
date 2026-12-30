-- Synthetic guests for local development only. Never run this against the
-- production database. The raw tokens are published here on purpose so the
-- three invitation shapes can be opened without the admin screens:
--   /i/dev-wedding-0000000000000000      wedding only, two seats
--   /i/dev-weekend-0000000000000000      wedding and Haldi
--   /i/dev-individual-00000000000000     wedding only, one seat
insert into public.invitations
  (external_id, token_hash, display_name, relationship, subgroup, side)
values
  ('dev-wedding', '0cee01ebd89be150b9e00b7faefdc041172bf1f24f83d293b5de911879e92660',
   'Asha Rao', 'friend', 'college', 'groom'),
  ('dev-weekend', '9b99f12706517bc13f68cd86dc832c3ebc16fd5911bf9c3f925f4320956e654c',
   'Nabin Patnaik', 'relative', 'maternal', 'bride'),
  ('dev-individual', '8bf0981aa60e9a8178da4b5654e226ec7d87724a55a63aea58644600c67eebe5',
   'Leena Das', 'other', 'work', 'mutual')
on conflict (external_id) do nothing;

insert into public.invitation_events (invitation_id, event_id, allowed_count)
select i.id, e.id, v.allowed
from (values
  ('dev-wedding', 'wedding', 2),
  ('dev-weekend', 'wedding', 4),
  ('dev-weekend', 'haldi', 2),
  ('dev-individual', 'wedding', 1)
) as v (external_id, slug, allowed)
join public.invitations i on i.external_id = v.external_id
join public.events e on e.slug = v.slug
on conflict (invitation_id, event_id) do nothing;
