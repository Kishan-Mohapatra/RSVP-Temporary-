import Link from "next/link";
import { previewsEnabled } from "../lib/fixtures";
export default function Home() {
  return (
    <main className="entry">
      <p className="wordmark">Megha &amp; Kishan</p>
      <h1>Your wedding invitation</h1>
      <p>
        Open the personal link in your WhatsApp invitation to see your schedule
        and RSVP.
      </p>
      {previewsEnabled && (
        <details open>
          <summary>Frontend preview</summary>
          <p>
            Try the invitation with sample guest details. Responses last until
            you refresh the page.
          </p>
          <Link className="primary" href="/preview/wedding">
            Preview wedding invitation
          </Link>
          <Link href="/preview/weekend">Preview both celebrations</Link>
          <Link href="/preview/individual">
            Preview an individual invitation
          </Link>
        </details>
      )}
    </main>
  );
}
