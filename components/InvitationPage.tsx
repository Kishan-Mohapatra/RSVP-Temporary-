"use client";

import Link from "next/link";
import { useState } from "react";
import type { Celebration, Invitation, ResponseDraft } from "../lib/types";
import EventActions from "./EventActions";
import RsvpWizard from "./RsvpWizard";

// Photographs come from Wikimedia Commons and are credited below the section.
// A place links out to the Google Maps app rather than embedding a map, so the
// guest gets directions in the tool they already use. The food card names no
// place, because a dish is not somewhere to travel to.
// The six tiles on the landing page. The full set, with distances and day
// plans, lives on /explore; this is only the hook.
const tiles = [
  {
    id: "konark",
    name: "Konark",
    sub: "The Sun Temple",
    photo: "/explore/konark.jpg",
    alt: "The main structure of the Sun Temple at Konark",
    wide: true,
  },
  {
    id: "puri",
    name: "Puri",
    sub: "Temple and coast",
    photo: "/explore/puri.jpg",
    alt: "The beach at Puri with fishing boats drawn up on the sand",
  },
  {
    id: "lingaraj",
    name: "Bhubaneswar",
    sub: "The old temples",
    photo: "/explore/lingaraj.jpg",
    alt: "The spire of the Lingaraj temple in Bhubaneswar",
  },
  {
    id: "barkul",
    name: "Chilika",
    sub: "The lagoon",
    photo: "/explore/barkul.jpg",
    alt: "Flamingos taking off over the shallows of Chilika lake",
    wide: true,
  },
  {
    id: "nandankanan",
    name: "Nandankanan",
    sub: "Forest zoo",
    photo: "/explore/nandankanan.jpg",
    alt: "A white tiger at Nandankanan Zoological Park",
  },
  {
    id: "raghurajpur",
    name: "Raghurajpur",
    sub: "Painters' village",
    photo: "/explore/raghurajpur.jpg",
    alt: "A painted pattachitra scroll from Raghurajpur",
  },
];
// A hand-drawn ring around a phrase, as if someone circled it in red pen on a
// note. The path is deliberately uneven so it does not read as a vector oval.
function Ring({ children }: { children: React.ReactNode }) {
  return (
    <span className="ring">
      {children}
      <svg
        className="ring-mark"
        viewBox="0 0 220 56"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M150 7C110 1 55 2 26 12 4 20 1 36 14 44c17 11 78 12 124 6 34-4 70-13 75-25 3-8-9-14-29-17" />
      </svg>
    </span>
  );
}
function Heading({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <header className="section-heading">
      <p className="eyebrow">{label}</p>
      <h2>{title}</h2>
      <p>{children}</p>
    </header>
  );
}
export default function InvitationPage({
  invite,
  initial = null,
  version = 0,
  live = false,
  locked = false,
  publicRsvp = false,
  relationships = [],
}: {
  invite: Invitation;
  initial?: ResponseDraft | null;
  version?: number;
  live?: boolean;
  locked?: boolean;
  publicRsvp?: boolean;
  relationships?: string[];
}) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState<ResponseDraft | null>(initial);
  const [savedVersion, setSavedVersion] = useState(version);
  // A celebration the server revealed once the guest named themselves. It is
  // held here, never in the page the visitor first receives.
  const [extra, setExtra] = useState<Celebration[]>([]);
  const launch = () => setOpen(true);
  const events = [...invite.events, ...extra].sort((a, b) =>
    a.start.localeCompare(b.start),
  );
  const shown: Invitation = { ...invite, events };
  const wedding = events.find((event) => event.id === "wedding");
  const cta = (
    <button className="primary" onClick={launch}>
      {saved
        ? locked
          ? "View your RSVP"
          : "Manage RSVP"
        : "Confirm attendance"}
    </button>
  );
  return (
    <main className="invitation" id="home">
      <header className="masthead">
        <p className="wordmark">Megha &amp; Kishan</p>
        <nav aria-label="Invitation">
          <a href="#home">Home</a>
          <a href="#events">Events</a>
          <Link href="/explore">Explore</Link>
          <button onClick={launch}>RSVP</button>
        </nav>
      </header>
      <img
        className="cover-photo"
        src="/photos/couple.jpg"
        width={2000}
        height={1125}
        alt="Megha and Kishan"
      />
      <section className="hero">
        <img
          className="floral upper"
          src="/artwork/floral-upper-left.png"
          alt=""
        />
        <img
          className="floral lower"
          src="/artwork/floral-lower-right.png"
          alt=""
        />
        <p className="eyebrow">Together with our families</p>
        <h1 className="names">
          Megha &amp; <span>Kishan</span>
        </h1>
        <h2>We’re getting married!</h2>
        <p>We’d love to have you with us as we begin this new chapter.</p>
        <div className="occasion">
          <div>
            <strong>31 January</strong>
            <span className="eyebrow">2027 · Sunday</span>
          </div>
          <div>
            <strong>{wedding?.venue}</strong>
            <span className="eyebrow">{wedding?.location}</span>
          </div>
        </div>
        {cta}
        <small>You can update your response and travel details later.</small>
      </section>
      <section id="events" className="section">
        <Heading label="The celebrations" title="Our wedding weekend">
          A little time together, a lifetime of memories.
        </Heading>
        <div className="schedule">
          {events.map((e) => (
              <article key={e.id} className="event">
                <p className="event-date">
                  <strong>{e.day}</strong>
                  <span>
                    {e.month} · {e.weekday}
                  </span>
                </p>
                <div className="event-detail">
                  <div className="event-title">
                    <h3>{e.title}</h3>
                    <b>{e.time}</b>
                  </div>
                  <p className="event-place">
                    {e.venue}
                    {e.location && <span>{e.location}</span>}
                  </p>
                  <p className="event-note">{e.description}</p>
                  <EventActions event={e} />
                </div>
              </article>
            ))}
        </div>
        <small>All times are in India Standard Time.</small>
      </section>
      <section id="explore" className="section">
        <Heading label="Staying on afterwards" title="A little more of Odisha">
          If you are staying a day or two after the wedding, there is a whole
          state within reach of the venue.
        </Heading>
        <p className="aside-note">
          None of this is part of the wedding. It is just what is worth seeing
          if you have the time.
        </p>
        <div className="bento">
          {tiles.map((t) => (
            <Link
              href="/explore"
              className={"tile" + (t.wide ? " tile-wide" : "")}
              key={t.id}
            >
              <img
                src={t.photo}
                width={1200}
                height={800}
                loading="lazy"
                decoding="async"
                alt={t.alt}
              />
              <span className="tile-label">
                <b>{t.name}</b>
                <small>{t.sub}</small>
              </span>
            </Link>
          ))}
        </div>
        <Link className="primary see-more" href="/explore">
          See more of Odisha
        </Link>
        <small>
          Distances, driving times and day plans are on that page.
        </small>
      </section>
      <section className="section">
        <Heading label="A quick local guide" title="Know before you arrive">
          We’ll keep the practical details updated as the wedding gets closer.
        </Heading>
        <div className="note">
          <span className="note-tape" aria-hidden="true" />
          <article>
            <h3>Getting back to the city</h3>
            <p>
              Uber and Ola stop running from the venue <Ring>after 10 pm</Ring>.
              The family has private cars, but with this many guests you may
              wait a while. Sort out your ride before the evening ends.
            </p>
          </article>
          <article>
            <h3>Food &amp; essentials</h3>
            <p>
              Zomato is not reliable here at odd hours. The local shops are
              good, but someone has to go in person, and most of them shut by
              10 pm. This is the countryside.
            </p>
          </article>
          <article>
            <h3>Leaving on 1 February</h3>
            <p>
              Everyone checks out that morning. Book your cab{" "}
              <Ring>the night before</Ring>. We are outside Bhubaneswar, so
              cabs do not simply turn up here.
            </p>
          </article>
        </div>
        <details>
          <summary>View local guide &amp; FAQs</summary>
          <h4>Can I change my travel dates?</h4>
          <p>
            Yes. Open Manage RSVP and choose Edit my RSVP to change your dates,
            or skip them until you know.
          </p>
          <h4>Where can I check the venue?</h4>
          <p>
            Your <a href="#events">event schedule</a> lists the venue
            information available for each celebration.
          </p>
        </details>
      </section>
      <section className="closing">
        <img
          className="closing-photo"
          src="/photos/couple.jpg"
          width={2000}
          height={1125}
          alt=""
        />
        <h2>See you in Odisha</h2>
        <p>
          Come for the celebration, stay for the laughter and make some memories
          with us.
        </p>
        {cta}
        <img
          className="floral lower"
          src="/artwork/floral-lower-right.png"
          alt=""
        />
      </section>
      <footer className="landing-footer">
        <p className="wordmark">Megha &amp; Kishan</p>
        <p className="eyebrow">31 January 2027 · Jatni, Odisha</p>
        <details>
          <summary>Questions? Contact the wedding organisers.</summary>
          <p>
            Reply to the WhatsApp message that brought you here to reach your
            host.
          </p>
        </details>
        {!live && (
          <details>
            <summary>About this preview</summary>
            <p>
              Use sample details. Responses stay in this page’s memory and clear
              on refresh. The organisers receive no guest information or
              calendar requests.
            </p>
          </details>
        )}
        {live && (
          <details>
            <summary>How we use your details</summary>
            <p>
              Your name, WhatsApp number and travel dates are visible only to
              the family organising the wedding, and are used to plan
              arrangements. A calendar email is used only if you ask for an
              invitation. Reply to your WhatsApp invitation to change or remove
              your details.
            </p>
          </details>
        )}
      </footer>
      {open && (
        <RsvpWizard
          invite={shown}
          saved={saved}
          version={savedVersion}
          live={live}
          locked={locked}
          publicRsvp={publicRsvp}
          relationships={relationships}
          onUnlock={(celebration) =>
            setExtra((current) =>
              current.some((e) => e.id === celebration.id)
                ? current
                : [...current, celebration],
            )
          }
          onSave={(response, next) => {
            setSaved(response);
            setSavedVersion(next);
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </main>
  );
}
