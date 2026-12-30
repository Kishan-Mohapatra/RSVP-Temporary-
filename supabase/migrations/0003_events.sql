-- The two celebrations. Times are stored as timezone-aware instants; the
-- Haldi venue and both Maps pins stay placeholders until the owner confirms them.
insert into public.events
  (slug, title, starts_at, ends_at, venue, location, maps_url, description, published, sort_order)
values
  (
    'haldi', 'Haldi',
    '2027-01-30T09:30:00Z', '2027-01-30T11:30:00Z',
    'Venue to be confirmed', null, null,
    'A joyful afternoon in yellow, with our closest people.',
    true, 1
  ),
  (
    'wedding', 'Wedding',
    '2027-01-31T03:30:00Z', '2027-01-31T10:00:00Z',
    'Prafulla Palace', 'Khordha Jatni Bypass', null,
    'Join us for the wedding ceremony and lunch.',
    true, 2
  )
on conflict (slug) do nothing;
