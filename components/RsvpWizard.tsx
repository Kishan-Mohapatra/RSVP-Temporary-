"use client";

import { useEffect, useRef, useState } from "react";
import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js/max";
import {
  blankResponse,
  type Celebration,
  type Invitation,
  type ResponseDraft,
} from "../lib/types";
import EventActions from "./EventActions";

type Props = {
  invite: Invitation;
  saved: ResponseDraft | null;
  version?: number;
  live?: boolean;
  locked?: boolean;
  publicRsvp?: boolean;
  relationships?: string[];
  onUnlock?: (celebration: Celebration) => void;
  onSave: (r: ResponseDraft, version: number) => void;
  onClose: () => void;
};
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
const countries = getCountries()
  .map((code) => ({
    code,
    label: regionNames.of(code) + " (+" + getCountryCallingCode(code) + ")",
  }))
  .sort((a, b) => a.label.localeCompare(b.label));
const dateText = (date: string) =>
  date
    ? new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeZone: "UTC",
      }).format(new Date(date + "T00:00:00Z"))
    : "Not provided";
const titles: Record<string, string> = {
  identify: "Who’s responding?",
  name: "What should we call you?",
  phone: "What’s your WhatsApp number?",
  email: "Where should we send your calendar invite?",
  counts: "Who’s joining you?",
  stay: "Where are you staying?",
  arrival: "When do you arrive?",
  departure: "When do you leave?",
  review: "Does everything look right?",
};
// Stored as a token rather than the label, so the wording can change later
// without rewriting what is already saved.
const STAYS = [
  {
    value: "family",
    label: "With family or relatives",
    hint: "Staying with people you know nearby.",
  },
  {
    value: "hotel",
    label: "At a hotel or guest house",
    hint: "We can point you to places close to the venue.",
  },
  {
    value: "undecided",
    label: "Still deciding",
    hint: "Perfectly fine \u2014 tell us whenever you know.",
  },
];
const hints: Record<string, string> = {
  identify:
    "Your first name tells us which celebrations you’re invited to. Your surname keeps you apart from anyone sharing it.",
  name: "Confirm the name we should use for your invitation.",
  phone: "We’ll use this for wedding-related updates only.",
  email: "Use the email connected to your calendar, or skip this step.",
  counts: "Please include yourself in the total.",
  stay: "Only so we know who might need a hand with a room — there is no wrong answer, and you can skip this if you are still deciding.",
  arrival: "If you know your travel plans, share your arrival date.",
  departure: "Share your departure date if you have booked travel.",
};
function Summary({
  invite,
  draft,
}: {
  invite: Invitation;
  draft: ResponseDraft;
}) {
  const attending = invite.events.some((e) => draft.answers[e.id] === "yes");
  return (
    <dl className="summary">
      <dt>Attendance</dt>
      <dd>
        {invite.events.map((e) => (
          <div key={e.id}>
            {e.title} ·{" "}
            {draft.answers[e.id] === "yes"
              ? "Attending · " +
                draft.counts[e.id] +
                (draft.counts[e.id] === 1 ? " guest" : " guests")
              : "Not attending"}
          </div>
        ))}
      </dd>
      <dt>Name</dt>
      <dd>{draft.name || invite.name}</dd>
      {attending && (
        <>
          <dt>WhatsApp</dt>
          <dd>{draft.phone}</dd>
          <dt>Calendar email</dt>
          <dd>
            {draft.email || "Not provided"}
            {draft.email && (
              <div>
                {draft.consent
                  ? "Calendar invitation requested"
                  : "No calendar invitation requested"}
              </div>
            )}
          </dd>
          <dt>Staying</dt>
          <dd>
            {STAYS.find((o) => o.value === draft.stay)?.label ?? "Not provided"}
          </dd>
          <dt>Arrival</dt>
          <dd>{dateText(draft.arrival)}</dd>
          <dt>Departure</dt>
          <dd>{dateText(draft.departure)}</dd>
        </>
      )}
    </dl>
  );
}
function Choice({
  name,
  checked,
  label,
  hint,
  select,
}: {
  name: string;
  checked: boolean;
  label: string;
  hint?: string;
  select: () => void;
}) {
  return (
    <label className="choice">
      <input type="radio" name={name} checked={checked} onChange={select} />
      <span>
        <b>{label}</b>
        {hint && <small>{hint}</small>}
      </span>
    </label>
  );
}
const PHOTOS = new Set(["wedding", "haldi"]);
export default function RsvpWizard({
  invite,
  saved,
  version = 0,
  live = false,
  locked = false,
  publicRsvp = false,
  relationships = [],
  onUnlock,
  onSave,
  onClose,
}: Props) {
  const [original] = useState(() => saved ?? blankResponse(invite));
  const [draft, setDraft] = useState(original);
  const [step, setStep] = useState(
    saved ? "existing" : publicRsvp ? "identify" : invite.events[0].id,
  );
  const [error, setError] = useState("");
  const [discard, setDiscard] = useState(false);
  const [busy, setBusy] = useState(false);
  // Reused while the answers stay the same, so a retry after a dropped
  // response returns the original receipt instead of writing twice.
  const requestId = useRef(crypto.randomUUID());
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(original);
  const accepted = invite.events.filter((e) => draft.answers[e.id] === "yes");
  const undecided = invite.events.filter((e) => !draft.answers[e.id]);
  const potential = [...accepted, ...undecided];
  // A public guest names themselves first, because that is what decides which
  // celebrations they are even shown. A private invitation already knows.
  const steps = [
    ...(publicRsvp ? ["identify"] : []),
    ...invite.events.map((e) => e.id),
    ...(potential.length ? (publicRsvp ? ["phone"] : ["name", "phone"]) : []),
    ...(potential.length
      ? [
          "email",
          ...(potential.some((e) => e.capacity > 1) ? ["counts"] : []),
          "stay",
          "arrival",
          "departure",
        ]
      : []),
    "review",
  ];
  const index = steps.indexOf(step);
  const event = invite.events.find((e) => e.id === step);
  const travel = step === "arrival" || step === "departure";
  // Nobody has to say where they are sleeping, so this one skips like the rest.
  const optional = travel || step === "email" || step === "stay";
  const done = step === "complete";
  const existing = step === "existing";
  const review = step === "review";
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const el = dialog.current;
    el?.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      el?.close();
      document.body.style.overflow = old;
      opener?.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    if (scroll.current) scroll.current.scrollTop = 0;
  }, [step, discard]);
  function update(values: Partial<ResponseDraft>) {
    setDraft((d) => ({ ...d, ...values }));
    setError("");
    requestId.current = crypto.randomUUID();
  }

  async function submit(result: ResponseDraft) {
    if (!live) {
      onSave(result, version);
      return true;
    }
    setBusy(true);
    try {
      if (publicRsvp) {
        const answerFor = (id: string) => ({
          attending: result.answers[id] === "yes",
          count: result.answers[id] === "yes" ? (result.counts[id] ?? 1) : 0,
        });
        const haldi = invite.events.find((e) => e.id === "haldi");
        const response = await fetch("/api/rsvp/public", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: result.name,
            surname: result.surname,
            relationship: result.relationship,
            whatsapp: result.phone || null,
            calendarEmail: result.email || null,
            calendarOptIn: result.consent,
            wedding: answerFor("wedding"),
            haldi: haldi ? answerFor("haldi") : null,
            stay: result.stay || null,
            arrivalDate: result.arrival || null,
            departureDate: result.departure || null,
          }),
        });
        const body = await response.json().catch(() => null);
        if (!response.ok) {
          setError(body?.message ?? "We couldn’t save that. Please try again.");
          return false;
        }
        onSave(result, version);
        return true;
      }
      const response = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expectedVersion: version,
          idempotencyKey: requestId.current,
          name: result.name || invite.name,
          whatsapp: result.phone || null,
          calendarEmail: result.email || null,
          calendarOptIn: result.consent,
          eventResponses: invite.events.map((e) => ({
            event: e.id,
            status: result.answers[e.id] === "yes" ? "accepted" : "declined",
            attendeeCount:
              result.answers[e.id] === "yes" ? result.counts[e.id] : 0,
          })),
          stay: result.stay || null,
          arrivalDate: result.arrival || null,
          departureDate: result.departure || null,
        }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        setError(body?.message ?? "We couldn’t save that. Please try again.");
        return false;
      }
      onSave(result, Number(body?.version ?? version + 1));
      return true;
    } catch {
      setError(
        "We couldn’t reach the server. Your answers are still here — try again.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }
  function go(target: string) {
    setError("");
    setStep(target);
  }
  function close() {
    if (dirty && !done && !existing) setDiscard(true);
    else onClose();
  }
  // Asks the server which celebrations this person may see. A guest who is on
  // no list simply carries on with the wedding, and is told nothing either way.
  async function identify(result: ResponseDraft) {
    setBusy(true);
    try {
      const response = await fetch("/api/haldi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: result.name,
          relationship: result.relationship,
        }),
      });
      if (!response.ok) {
        setError("We couldn’t check that just now. Please try again.");
        return undefined;
      }
      const body = await response.json().catch(() => null);
      const unlocked = (body?.haldi ?? null) as Celebration | null;
      if (unlocked) onUnlock?.(unlocked);
      return { unlocked };
    } catch {
      setError("We couldn’t reach the server. Please try again.");
      return undefined;
    } finally {
      setBusy(false);
    }
  }

  function advance() {
    if (busy) return;
    if (step === "identify") {
      const name = draft.name.trim();
      const surname = draft.surname.trim();
      if (!name) return setError("Enter your first name.");
      if (!surname) return setError("Enter your surname.");
      if (!draft.relationship)
        return setError("Choose how you know Megha or Kishan.");
      const result = { ...draft, name, surname };
      setDraft(result);
      void identify(result).then((outcome) => {
        if (!outcome) return;
        // An unlocked celebration is earlier in the weekend than the wedding,
        // so it becomes the first question rather than the last.
        go(outcome.unlocked ? outcome.unlocked.id : invite.events[0].id);
      });
      return;
    }
    if (event && !draft.answers[event.id])
      return setError("Choose an answer to continue.");
    if (step === "name") {
      if (!draft.name.trim())
        return setError("Enter the name you’d like us to use.");
      update({ name: draft.name.trim() });
    }
    if (step === "phone") {
      const phone = parsePhoneNumberFromString(draft.phone, {
        defaultCountry: draft.country as CountryCode,
        extract: false,
      });
      if (!phone?.isValid())
        return setError(
          "Enter a valid WhatsApp number, including the country code if needed.",
        );
      update({ phone: phone.number, country: phone.country ?? draft.country });
    }
    if (step === "email") {
      const email = draft.email.trim();
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        return setError("Enter a valid email address or skip this step.");
      if (!email && draft.consent)
        return setError(
          "Enter an email address for the invite, or skip this step.",
        );
      update({ email, consent: Boolean(email && draft.consent) });
    }
    if (
      step === "departure" &&
      draft.arrival &&
      draft.departure &&
      draft.departure < draft.arrival
    )
      return setError("Choose a departure on or after your arrival date.");
    if (review) {
      const result = accepted.length
        ? { ...draft }
        : { ...blankResponse(invite), answers: draft.answers };
      result.counts = Object.fromEntries(
        invite.events.map((e) => [
          e.id,
          result.answers[e.id] === "yes" ? draft.counts[e.id] : 0,
        ]),
      );
      setDraft(result);
      void submit(result).then((ok) => {
        if (ok) go("complete");
      });
      return;
    }
    go(steps[index + 1]);
  }
  function choose(answer: "yes" | "no") {
    if (!event) return;
    update({
      answers: { ...draft.answers, [event.id]: answer },
      counts: {
        ...draft.counts,
        [event.id]: Math.max(1, draft.counts[event.id] || 1),
      },
    });
  }
  function skip() {
    update(step === "email" ? { email: "", consent: false } : { [step]: "" });
    go(steps[index + 1]);
  }
  const ask = event
    ? invite.events.length === 1
      ? "Will you join us?"
      : event.id === "wedding"
        ? "Will you join our wedding?"
        : "Will you join us for " + event.title + "?"
    : "";
  const title = discard
    ? "Leave without saving?"
    : existing
      ? "Your RSVP preview"
      : done
        ? accepted.length
          ? live
            ? "Confirmed. See you there!"
            : "Preview complete."
          : "Thank you for letting us know."
        : event
          ? event.title
          : review && !accepted.length
            ? "We’ll miss you!"
            : titles[step];
  const stage = event
    ? "Attendance" +
      (invite.events.length > 1
        ? " · " + (index + 1) + " of " + invite.events.length
        : "")
    : review
      ? "Review"
      : travel
        ? "Travel details · Optional"
        : "Your details";
  return (
    <dialog
      ref={dialog}
      className="wizard"
      aria-labelledby="question"
      onCancel={(e) => {
        e.preventDefault();
        if (discard) setDiscard(false);
        else close();
      }}
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!discard && !done && !existing) advance();
        }}
      >
        <header className="wizard-head">
          <div>
            {!discard && index > 0 && (
              <button type="button" onClick={() => go(steps[index - 1])}>
                ‹ Back
              </button>
            )}
          </div>
          <span className="wordmark">Megha &amp; Kishan</span>
          <button
            type="button"
            onClick={() => (discard ? setDiscard(false) : close())}
          >
            {discard ? "Cancel" : "Close ×"}
          </button>
        </header>
        <div className="wizard-scroll" ref={scroll}>
          {index >= 0 && !discard && (
            <div className="progress">
              <span>{stage}</span>
              <progress
                aria-label="RSVP progress"
                max={steps.length}
                value={index + 1}
              />
            </div>
          )}
          <section
            className={
              "question" + (event && !discard ? " question-event" : "")
            }
            aria-describedby={error ? "validation-error" : undefined}
          >
            {event && !discard && PHOTOS.has(event.id) && (
              <img
                className="event-photo"
                src={"/rsvp/" + event.id + ".jpg"}
                alt=""
              />
            )}
            <h2 id="question" tabIndex={-1} ref={heading}>
              {title}
            </h2>
            {discard ? (
              <p>Your changes will be lost.</p>
            ) : (
              <>
                {event && (
                  <>
                    <p>
                      {event.dateLabel}
                      <br />
                      {event.time} IST
                      {event.location && (
                        <>
                          <br />
                          {event.venue} · {event.location}
                        </>
                      )}
                    </p>
                    {event.description && <p>{event.description}</p>}
                    <fieldset>
                      <legend className="visually-hidden">{ask}</legend>
                      <Choice
                        name="attendance"
                        checked={draft.answers[event.id] === "yes"}
                        label="Yes, I’ll be there"
                        hint="Looking forward to celebrating!"
                        select={() => choose("yes")}
                      />
                      <Choice
                        name="attendance"
                        checked={draft.answers[event.id] === "no"}
                        label="No, I can’t make it"
                        hint="Send your regrets"
                        select={() => choose("no")}
                      />
                    </fieldset>
                  </>
                )}
                {hints[step] && <p>{hints[step]}</p>}
                {step === "identify" && (
                  <>
                    <label>
                      First name
                      <input
                        autoComplete="given-name"
                        maxLength={60}
                        value={draft.name}
                        onChange={(e) => update({ name: e.target.value })}
                      />
                    </label>
                    <label>
                      Surname
                      <input
                        autoComplete="family-name"
                        maxLength={60}
                        value={draft.surname}
                        onChange={(e) => update({ surname: e.target.value })}
                      />
                    </label>
                    <label>
                      How you know us
                      <select
                        value={draft.relationship}
                        onChange={(e) =>
                          update({ relationship: e.target.value })
                        }
                      >
                        <option value="">Please choose</option>
                        {relationships.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </label>
                  </>
                )}
                {step === "name" && (
                  <label>
                    Full name
                    <input
                      autoComplete="name"
                      maxLength={120}
                      value={draft.name}
                      onChange={(e) => update({ name: e.target.value })}
                    />
                  </label>
                )}
                {step === "phone" && (
                  <>
                    <label>
                      Country code
                      <select
                        value={draft.country}
                        onChange={(e) => update({ country: e.target.value })}
                      >
                        {countries.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      WhatsApp number
                      <input
                        type="tel"
                        autoComplete="tel"
                        placeholder="Enter mobile number"
                        value={draft.phone}
                        onChange={(e) => update({ phone: e.target.value })}
                      />
                    </label>
                  </>
                )}
                {step === "email" && (
                  <>
                    <label>
                      Email address
                      <input
                        type="email"
                        maxLength={254}
                        autoComplete="email"
                        placeholder="you@example.com"
                        value={draft.email}
                        onChange={(e) => update({ email: e.target.value })}
                      />
                    </label>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={draft.consent}
                        onChange={(e) => update({ consent: e.target.checked })}
                      />
                      I’d like a calendar invitation for the events I’m
                      attending.
                    </label>
                  </>
                )}
                {step === "counts" &&
                  accepted.map((e) => (
                    <fieldset key={e.id} aria-label={e.title + " guest count"}>
                      <legend>
                        {accepted.length > 1 ? e.title : "Guests attending"}
                      </legend>
                      {Array.from({ length: e.capacity }, (_, i) => i + 1).map(
                        (n) => (
                          <Choice
                            key={n}
                            name={"count-" + e.id}
                            checked={draft.counts[e.id] === n}
                            label={
                              n === 1
                                ? "Just me"
                                : n === 2
                                  ? "Two of us"
                                  : n + " guests"
                            }
                            hint={
                              n < 3
                                ? n + (n === 1 ? " guest" : " guests")
                                : undefined
                            }
                            select={() => {
                              const counts = { ...draft.counts, [e.id]: n };
                              if (e === accepted[0])
                                accepted.slice(1).forEach((other) => {
                                  counts[other.id] = Math.min(
                                    n,
                                    other.capacity,
                                  );
                                });
                              update({ counts });
                            }}
                          />
                        ),
                      )}
                    </fieldset>
                  ))}
                {step === "stay" && (
                  <fieldset>
                    <legend className="visually-hidden">
                      Where are you staying?
                    </legend>
                    {STAYS.map((o) => (
                      <Choice
                        key={o.value}
                        name="stay"
                        checked={draft.stay === o.value}
                        label={o.label}
                        hint={o.hint}
                        select={() => update({ stay: o.value })}
                      />
                    ))}
                  </fieldset>
                )}
                {travel && (
                  <label>
                    {step === "arrival" ? "Arrival date" : "Departure date"}
                    <input
                      type="date"
                      min={(step === "departure" && draft.arrival) || undefined}
                      value={draft[step]}
                      onChange={(e) => update({ [step]: e.target.value })}
                    />
                  </label>
                )}
                {(review || existing) && (
                  <>
                    <p>
                      {existing
                        ? "Review your response or update it if your plans change."
                        : accepted.length
                          ? "You can go back to change any details."
                          : "Please confirm that you’re unable to attend."}
                    </p>
                    <Summary invite={invite} draft={draft} />
                  </>
                )}
                {done && (
                  <>
                    <p>
                      {accepted.length
                        ? live
                          ? "Your response is saved. We can’t wait to celebrate with you."
                          : "Nothing was saved — this is a preview of the real thing."
                        : "We’ll miss celebrating with you."}
                    </p>
                    {live && publicRsvp && accepted.length > 0 && (
                      <aside className="ack">
                        <h3>If your plans change</h3>
                        <p>
                          There is no login here. Open this page again and
                          answer with the same first name, surname and WhatsApp
                          number, and your new answer replaces this one.
                        </p>
                        <p>
                          Answer from a different number and we will read it as
                          a different person, so please use the same one.
                        </p>
                      </aside>
                    )}
                    {accepted.map((e) => (
                      <article className="receipt" key={e.id}>
                        <h3>{e.title}</h3>
                        <p>
                          {e.dateLabel} · {e.time} IST
                        </p>
                        <p>{e.venue}</p>
                        {e.location && <p>{e.location}</p>}
                        <EventActions event={e} />
                      </article>
                    ))}
                  </>
                )}
              </>
            )}
            {error && (
              <p id="validation-error" className="error" role="alert">
                {error}
              </p>
            )}
          </section>
        </div>
        <footer className="wizard-foot">
          {discard ? (
            <>
              <button
                type="button"
                className="primary"
                onClick={() => setDiscard(false)}
              >
                Keep editing
              </button>
              <button type="button" onClick={onClose}>
                Discard changes
              </button>
            </>
          ) : existing ? (
            <>
              {locked ? (
                <small>
                  RSVPs are closed. Contact the family if your plans changed.
                </small>
              ) : (
                <button
                  type="button"
                  className="primary"
                  onClick={() => go(steps[0])}
                >
                  Edit my RSVP
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  location.hash = "events";
                }}
              >
                View event details
              </button>
            </>
          ) : done ? (
            <>
              {(!live || !publicRsvp) && (
                <small>
                  {live
                    ? "Saved. Reopen your invitation link any time to change it."
                    : "This response stays in this tab until refresh. Nothing was sent."}
                </small>
              )}
              <button type="button" className="primary" onClick={onClose}>
                Back to invitation
              </button>
            </>
          ) : (
            <>
              {!live && (index === 0 || review) && (
                <small>
                  {review
                    ? "Preview only. The organisers won’t receive this response."
                    : "Use sample details for this preview."}
                </small>
              )}
              {live && review && (
                <small>
                  Your name, number and travel dates go to the family organising
                  the wedding. You can update them later.
                </small>
              )}
              <button className="primary" type="submit" disabled={busy}>
                {busy
                  ? "Saving…"
                  : review
                    ? accepted.length
                      ? "Confirm RSVP"
                      : "Submit regrets"
                    : "Continue"}
              </button>
              {optional && (
                <button type="button" onClick={skip}>
                  Skip for now
                </button>
              )}
            </>
          )}
        </footer>
      </form>
    </dialog>
  );
}
