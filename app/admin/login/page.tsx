"use client";

import { useState } from "react";
import { createBrowserClient } from "@supabase/ssr";

export default function AdminLogin() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn() {
    setBusy(true);
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) {
      setError("Supabase is not configured for this deployment.");
      setBusy(false);
      return;
    }
    const supabase = createBrowserClient(url, key);
    const { error: failure } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin + "/auth/callback" },
    });
    if (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  return (
    <main className="admin-login">
      <h1>Wedding RSVP admin</h1>
      <p>
        Only the organiser accounts on the allowlist can sign in. Everyone else
        is rejected, even with a valid Google account.
      </p>
      <button type="button" onClick={signIn} disabled={busy}>
        {busy ? "Opening Google…" : "Continue with Google"}
      </button>
      {error && <p className="problems">{error}</p>}
    </main>
  );
}
