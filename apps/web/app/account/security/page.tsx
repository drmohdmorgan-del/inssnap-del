"use client";
/** Account security: passkey registration — IEC Credentials Standard (2026-12-13). */
import { useEffect, useState } from "react";
import { passkeySupported, registerPasskey } from "../../../lib/passkey-client";

export default function SecurityPage() {
  const [state, setState] = useState<"checking" | "signed-out" | "ready" | "done">("checking");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    setSupported(passkeySupported());
    fetch("/api/auth/me").then((r) => setState(r.ok ? "ready" : "signed-out")).catch(() => setState("signed-out"));
  }, []);

  async function add() {
    setError(null); setBusy(true);
    try { await registerPasskey(); setState("done"); }
    catch (e) { setError(e instanceof Error ? e.message : "Passkey registration failed."); }
    finally { setBusy(false); }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-navy p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white p-8 shadow-2xl">
        <h1 className="mb-1 text-2xl font-bold tracking-tight text-brand-navy">Account security</h1>
        <p className="mb-6 text-sm text-brand-navy-light/60">
          Add a passkey to sign in with Face, fingerprint, or your device PIN.
          Your password keeps working as a fallback.
        </p>
        {state === "checking" && <p className="text-sm">Checking your session…</p>}
        {state === "signed-out" && (
          <div className="space-y-4">
            <p className="text-sm text-brand-navy">Sign in first, then add your passkey here.</p>
            <a href="/login?next=/account/security" className="block w-full rounded-lg bg-brand-violet px-4 py-2.5 text-center text-sm font-semibold text-white">Sign in</a>
          </div>
        )}
        {state === "ready" && (
          <div className="space-y-4">
            {!supported && <p className="text-sm text-red-600">This browser does not support passkeys.</p>}
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button type="button" onClick={add} disabled={busy || !supported}
              className="w-full rounded-lg bg-brand-violet px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
              {busy ? "Waiting for your device…" : "Add a passkey"}
            </button>
          </div>
        )}
        {state === "done" && <p className="text-sm text-brand-navy">Passkey added. Next time, use “Sign in with a passkey” on the sign-in page.</p>}
      </div>
    </main>
  );
}
