import type { Metadata } from "next";
import Link from "next/link";
import ExploreGuide from "../../components/ExploreGuide";

export const metadata: Metadata = {
  title: "Megha & Kishan · Exploring Odisha",
  description: "Ideas for guests staying on after the wedding",
  robots: { index: false, follow: false },
};

// Nothing here comes from the database, so the page is built once and served
// from the edge.
export default function Explore() {
  return (
    <main id="top" className="invitation">
      <header className="masthead">
        <p className="wordmark">Megha &amp; Kishan</p>
        <nav aria-label="Exploring Odisha">
          <Link href="/">Invitation</Link>
          <a href="#places">Places</a>
          <a href="#plans">Plan your days</a>
        </nav>
      </header>

      <section className="hero explore-hero">
        <p className="eyebrow">Staying on afterwards</p>
        <h1>A few days in Odisha</h1>
        <p className="standfirst">
          If you are staying a day or two after the wedding, here is what is
          near enough to be worth it, how far each one is from the venue, and
          what fits together in a day.
        </p>
        <p className="aside-note">
          None of this is part of the wedding. There is nothing to reply to and
          nothing to book with us &mdash; it is simply what we would tell you if
          you asked.
        </p>
      </section>

      <ExploreGuide />

      <section className="section">
        <img
          className="place-photo"
          src="/explore/food.jpg"
          width={1200}
          height={800}
          loading="lazy"
          decoding="async"
          alt="A slice of chhena poda, a baked Odia cheese dessert"
        />
        <div className="place-body">
          <p className="eyebrow">Wherever you end up</p>
          <h3>Eat the local thing</h3>
          <p>
            Dahibara aloodum for a savoury stop, chhena poda for something
            sweet, and dalma or pakhala if you want the everyday cooking rather
            than the festival kind. Ask whoever is driving you; they will know
            better than any list.
          </p>
        </div>
      </section>

      <section className="section">
        <details>
          <summary>Before you set out</summary>
          <p>
            The inner shrines at Lingaraj and at the Jagannath temple in Puri
            are open to Hindu visitors only. Nandankanan and Kala Bhoomi are
            closed on Mondays. Darshan queues and temple timings move around.
            Boating on Chilika depends on the weather, and dolphins are never
            guaranteed. Photography is restricted in places, and the sea at Puri
            has a strong undertow.
          </p>
          <p>
            Check opening hours before you travel. Distances and driving times
            on this page are approximate, measured by road from the wedding
            venue, and are not adjusted for traffic.
          </p>
        </details>
      </section>

      <section className="section">
        <details className="credits">
          <summary>Photo credits</summary>
          <p>
            All photographs are from{" "}
            <a
              href="https://commons.wikimedia.org/"
              target="_blank"
              rel="noreferrer"
            >
              Wikimedia Commons
            </a>
            . White tiger at Nandankanan: public domain. Chilika by the
            Government of Odisha,{" "}
            <a
              href="https://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY 4.0
            </a>
            . Lingaraj temple spires by Andrew Moore,{" "}
            <a
              href="https://creativecommons.org/licenses/by-sa/2.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY-SA 2.0
            </a>
            . Dhauli by Subhashish Panigrahi and Mukteshwar by Bernard Gagnon, both{" "}
            <a
              href="https://creativecommons.org/licenses/by-sa/3.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY-SA 3.0
            </a>
            . Khandagiri by Phadke09, Puri by Kritzolina, Raghurajpur by Sumit
            Surai, Konark by Subhrajyoti07 and chhena poda by
            Subhransuphotography, all{" "}
            <a
              href="https://creativecommons.org/licenses/by-sa/4.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY-SA 4.0
            </a>
            .
          </p>
        </details>
      </section>

      <footer className="landing-footer">
        <p>
          <Link href="/">Back to the invitation</Link>
        </p>
      </footer>
    </main>
  );
}
