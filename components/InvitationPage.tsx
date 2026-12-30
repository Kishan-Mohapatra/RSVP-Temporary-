"use client";

import { useState } from "react";
import type { Celebration, Invitation, ResponseDraft } from "../lib/types";
import EventActions from "./EventActions";
import RsvpWizard from "./RsvpWizard";

// Photographs come from Wikimedia Commons and are credited below the section.
// A place links out to the Google Maps app rather than embedding a map, so the
// guest gets directions in the tool they already use. The food card names no
// place, because a dish is not somewhere to travel to.
const destinations = [
  {
    title: "Bhubaneswar",
    type: "A heritage half-day",
    intro: "Temples, caves and local food.",
    detail:
      "Pick a temple visit or a cave walk, then stop for lunch in the city. Check opening hours before setting out.",
    photo: "/explore/bhubaneswar.jpg",
    alt: "The Lingaraja temple in Bhubaneswar",
    place: "Lingaraj Temple, Bhubaneswar",
  },
  {
    title: "Puri & Konark",
    type: "A full-day escape",
    intro: "Coastline and architecture, time permitting.",
    detail:
      "Plan around one main stop, Puri’s coast or the Sun Temple at Konark. Check travel times with your driver before adding the other.",
    photo: "/explore/konark.jpg",
    alt: "The main structure of the Sun Temple at Konark",
    place: "Konark Sun Temple",
  },
  {
    title: "Taste of Odisha",
    type: "A short local outing",
    intro: "Dahibara Aloodum, Chhena Poda and more.",
    detail:
      "Try Dahibara Aloodum for a savoury stop or Chhena Poda for something sweet. Ask your host where to try Dalma or Pakhala nearby.",
    photo: "/explore/food.jpg",
    alt: "A slice of chhena poda, a baked Odia cheese dessert",
    place: "",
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
          <a href="#explore">Explore</a>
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
                <div className="date-stamp">
                  <strong>{e.day}</strong>
                  <span className="eyebrow">{e.weekday} · Jan</span>
                </div>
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
        <Heading label="Beyond the wedding" title="A little more of Odisha">
          If you have some time between celebrations, there’s a whole place to
          discover.
        </Heading>
        {destinations.map((d, index) => (
          <article className="destination" key={d.title}>
            <img
              className={"destination-slot tone-" + index}
              src={d.photo}
              width={1200}
              height={800}
              loading="lazy"
              decoding="async"
              alt={d.alt}
            />
            <p className="eyebrow">{d.type}</p>
            <h3>{d.title}</h3>
            <p>{d.intro}</p>
            <details>
              <summary aria-label={"Explore " + d.title}>Explore</summary>
              <p>{d.detail}</p>
              <p>{invite.outingTip}</p>
              {d.place && (
                <a
                  href={
                    "https://www.google.com/maps/search/?api=1&query=" +
                    encodeURIComponent(d.place)
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  Open {d.place} in Google Maps ↗
                </a>
              )}
            </details>
          </article>
        ))}
        <small>
          Choose outings once travel timings and opening hours are confirmed.
        </small>
        <details className="credits">
          <summary>Photo credits</summary>
          <p>
            Lingaraj temple spires by Andrew Moore,{" "}
            <a
              href="https://creativecommons.org/licenses/by-sa/2.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY-SA 2.0
            </a>
            . Konark Sun Temple by Subhrajyoti07 and chhena poda by
            Subhransuphotography, both{" "}
            <a
              href="https://creativecommons.org/licenses/by-sa/4.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY-SA 4.0
            </a>
            , via{" "}
            <a
              href="https://commons.wikimedia.org/"
              target="_blank"
              rel="noreferrer"
            >
              Wikimedia Commons
            </a>
            .
          </p>
        </details>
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
