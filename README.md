# Megha & Kishan’s wedding RSVP

A mobile-first Next.js frontend for the 31 January 2027 wedding. The invitation and full-screen RSVP follow the Mobile RSVP V1 Figma frames. The three previews use fictional guests. Responses stay in React state and disappear on refresh. Calendar links and downloads work locally. No RSVP service or credentials are required.

## Run locally

Use Node.js 24 and npm from this directory.

```sh
npm ci
npm run dev
```

Open [the wedding invitation](http://localhost:3000/preview/wedding), [the Haldi and wedding invitation](http://localhost:3000/preview/weekend), or [the individual invitation](http://localhost:3000/preview/individual). The root page links to all three. Use “Manage RSVP” after confirmation to edit a response in the same tab.

## Verify and build

```sh
npm test
npm run build
```

The Playwright suite uses installed Google Chrome. It starts the local app if needed. The production build uses the pinned versions in `package-lock.json`. The fonts and two floral accents are served from the app.

## Vercel

Choose the directory containing this project's `package.json` as the Vercel Root Directory. If importing the parent design workspace, select `wedding-rsvp`. Use the Next.js preset, Node.js 24.x, `npm ci` and `npm run build`. Leave the output directory at its framework default. The sample invitations name the Haldi, so the root page hides them and `/preview/*` returns 404 on a production build. To show them on a deployed preview, set `PREVIEW_ROUTES=on` and redeploy. The value is read at build time.

## Database and admin

The app runs without a database: `/preview/*` still works, `/invitation` returns
404 and `/i/<token>` sends the guest to `/invalid`. To run the real flow, point
it at a Supabase project.

1. Copy `.env.example` to `.env.local` and fill in the project URL, the
   publishable key, the secret key and `ADMIN_BOOTSTRAP_EMAIL`.
2. Apply `supabase/migrations/*.sql` in filename order, then `supabase/seed.sql`
   for three synthetic guests. The SQL editor in the Supabase dashboard is
   enough; `supabase db push` works if you have the CLI.
3. In Supabase Auth, enable the Google provider and add
   `<origin>/auth/callback` to the redirect allowlist.
4. Open `/admin/login`. The first sign-in by `ADMIN_BOOTSTRAP_EMAIL` claims the
   owner seat, but only while `admin_users` is empty. Add further organisers as
   rows in that table.

The seeded links are `/i/dev-wedding-0000000000000000`,
`/i/dev-weekend-0000000000000000` and `/i/dev-individual-00000000000000`.

### How access works

An invitation link carries 32 random bytes. Only its SHA-256 hash is stored, so
a database copy cannot be turned back into working links. Opening one creates a
separate random session, sets an HttpOnly cookie and redirects to `/invitation`
without the token. Every read and write re-checks that session.

A guest sees only the events with a row in `invitation_events`. Nothing else
reaches the HTML, the API payload, the maps or the calendar exports.

`public.rsvp_submit` does the whole write in one transaction: it locks the
invitation row, checks the deadline, replays an identical request instead of
writing twice, rejects a stale version, and refuses a guest count above the
allowance.

## Before real guests

Confirm the Haldi venue, both Google Maps pins, the organiser contacts and the
RSVP deadline, then set `deadline_at` on the invitations. Replace the sample
rows with the real guest list through the admin import, and check one invitation
of each shape before any link is sent.

Still to build: automated Google Calendar invitations (section 9 of the
handoff). Guests can already add events themselves from the confirmation
screen.
