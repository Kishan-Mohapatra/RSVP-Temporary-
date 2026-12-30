"use client";

import { useState } from "react";
import {
  CATEGORIES,
  DESTINATIONS,
  mapsSearch,
  type Category,
} from "../lib/explore/destinations";
import {
  BANDS,
  ITINERARIES,
  placesOf,
  routeUrl,
  type Band,
} from "../lib/explore/itineraries";

// Filtering is the only thing on this page that needs the client. The cards
// themselves are plain markup, so the page still reads with scripting off:
// "All" and "Everything" are the default, and nothing is hidden until a
// visitor chooses to hide it.
export default function ExploreGuide() {
  const [category, setCategory] = useState<Category | "All">("All");
  const [band, setBand] = useState<Band | "Everything">("Everything");

  const places =
    category === "All"
      ? DESTINATIONS
      : DESTINATIONS.filter((d) => d.category === category);
  const plans =
    band === "Everything"
      ? ITINERARIES
      : ITINERARIES.filter((i) => i.band === band);

  return (
    <>
      <section id="places" className="section">
        <header className="section-heading">
          <h2>Where you could go</h2>
          <p>
            Distances are by road from the wedding venue at Jatni, rounded to
            the nearest few kilometres.
          </p>
        </header>

        <div className="filters" role="group" aria-label="Filter by interest">
          {(["All", ...CATEGORIES] as const).map((c) => (
            <button
              key={c}
              type="button"
              className={"chip" + (category === c ? " on" : "")}
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="places">
          {places.map((d) => (
            <article className="place" key={d.id}>
              {d.photo && (
                <img
                  className="place-photo"
                  src={d.photo}
                  width={1200}
                  height={800}
                  loading="lazy"
                  decoding="async"
                  alt={d.alt ?? ""}
                />
              )}
              <div className="place-body">
                <p className="eyebrow">
                  {d.category} · {d.region}
                </p>
                <h3>{d.name}</h3>
                <p>{d.blurb}</p>
                <dl className="place-facts">
                  <div>
                    <dt>From the venue</dt>
                    <dd>about {d.km} km</dd>
                  </div>
                  <div>
                    <dt>Drive</dt>
                    <dd>{d.drive}</dd>
                  </div>
                  <div>
                    <dt>Give it</dt>
                    <dd>{d.stay}</dd>
                  </div>
                </dl>
                <details>
                  <summary aria-label={"More about " + d.name}>More</summary>
                  <p>{d.detail}</p>
                  {d.note && <p className="caution">{d.note}</p>}
                </details>
                <a
                  className="text-action"
                  href={mapsSearch(d.place)}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open in Google Maps ↗
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="plans" className="section">
        <header className="section-heading">
          <h2>Plan your days</h2>
          <p>
            Each day stays on one road out of the venue, so you are never
            doubling back over the same stretch.
          </p>
        </header>

        <div className="filters" role="group" aria-label="Filter by time">
          {(["Everything", ...BANDS] as const).map((b) => (
            <button
              key={b}
              type="button"
              className={"chip" + (band === b ? " on" : "")}
              aria-pressed={band === b}
              onClick={() => setBand(b)}
            >
              {b}
            </button>
          ))}
        </div>

        <div className="plans">
          {plans.map((i) => (
            <article className="plan" key={i.id}>
              <p className="eyebrow">
                {i.band} · {i.pace}
              </p>
              <h3>{i.name}</h3>
              <p>{i.summary}</p>
              <p className="plan-meta">
                {i.duration} · about {i.km} km round trip
              </p>

              <div className="plan-strip" aria-hidden="true">
                {placesOf(i)
                  .filter((d) => d.photo)
                  .slice(0, 4)
                  .map((d, n) => (
                    <img
                      key={d.id + n}
                      src={d.photo}
                      width={1200}
                      height={800}
                      loading="lazy"
                      decoding="async"
                      alt=""
                    />
                  ))}
              </div>

              {i.days.map((day) => (
                <div className="plan-day" key={day.label}>
                  <h4>{day.label}</h4>
                  <ol className="timeline">
                    {day.stops.map((s, n) => {
                      const d = DESTINATIONS.find((x) => x.id === s.id);
                      if (!d) return null;
                      return (
                        <li key={s.id + n}>
                          <b>{s.at}</b>
                          <span>{d.name}</span>
                          <small>
                            about {d.km} km · {d.stay}
                          </small>
                          {s.note && <small className="stop-note">{s.note}</small>}
                        </li>
                      );
                    })}
                  </ol>
                </div>
              ))}

              <a
                className="text-action"
                href={routeUrl(i)}
                target="_blank"
                rel="noreferrer"
              >
                Open the whole route in Google Maps ↗
              </a>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
