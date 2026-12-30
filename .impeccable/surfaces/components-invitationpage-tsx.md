---
version: 1
slug: "components-invitationpage-tsx"
primary_target: "components/InvitationPage.tsx"
related_targets: ["app/globals.css","components/RsvpWizard.tsx"]
---

# Surface brief — public wedding invitation

Scope: app/page.tsx, components/InvitationPage.tsx, components/RsvpWizard.tsx,
app/explore/page.tsx, components/ExploreGuide.tsx, app/globals.css.
Mode: Persuade. Audience: invited guests opening a WhatsApp link on a phone.
Job: understand the weekend and answer. Proof: the real celebrations, places
and times. Constraint: texture only on this branch — no route, data, gating or
validation change, and the Haldi stays server-gated.

## Direction contract

THESIS: A wedding invitation set like a studio's work, where the photographs
carry every colour and the type is the loudest thing on the page. It refuses
the wedding-stationery default this project shipped until now: parchment
ground, copperplate script, hairline rules and a burgundy accent.

OWN-WORLD: Two grounds and nothing between them — near-black #0B0B0B and paper
white #FFFFFF, alternating full-bleed. One face, Archivo, from 11px tracked
caps to display sizes set tight at -0.035em and ending in a full stop.
Photographs are full-bleed and uncropped by ornament; they hold all the colour.
Section marks are an arrow and a parenthesis, "→ (schedule)". Lists carry
two-digit numerals against parenthesised labels. Rules are 1px, the only
drawn line in the world. No accent colour, no shadow, no radius above 2px.

STORY: The guest lands on a photograph with the couple's names and the date
set over it, reads the weekend as a numbered sequence, sees where each
celebration is, and answers. They leave knowing the date, the place, and that
they have replied.

FIRST VIEWPORT: Black. The wordmark at 11px tracked caps top-left, "RSVP" the
same size top-right. A full-bleed photograph under it, dimmed. Over its lower
third, "megha & kishan." set at clamp(44px, 13vw, 92px), weight 500, tracking
-0.035em, lowercase with the stop. Beneath it one line of 13px caps giving
date and place. The primary action sits directly under that as a white pill
carrying "→ confirm attendance", no scroll needed.

FORM: Pinned whole by the user, seed: none (pinned) — "This is the Design
Texture I would love to see. So change the Design texture Only ( no backend or
other logics but only the design )", with a reference image of the Strive
studio site supplied in the same message.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the
finish review, the verdict, DESIGN.md, and every shipping raster carrying its
provenance"
