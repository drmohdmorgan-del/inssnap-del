"use client";
/** Forgot / reset password — IEC Credentials Standard (2026-12-13). */
import { useState } from "react";
import PasswordInput from "../../components/PasswordInput";

const inputCls =
  "w-full rounded-lg border border-brand-navy-light/25 px-3 py-2 text-sm focus:border-brand-violet focus:outline-none focus:ring-2 focus:ring-brand-violet/30";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [sent, setSent] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function requestCode(e: React.FormEvent) {
    e.preventDefault(); setError(null); setLoading(true);
    const res = await fetch("/api/auth/forgot", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setLoading(false);
    if (!res.ok) { const d = await res.json().catch(() => ({})); setError(d.error || "Request failed."); return; }
    setSent(true);
  }

  async function reset(e: React.FormEvent) {
    e.preventDefault(); setError(null);
    if (newPassword !== confirm) { setError("Passwords do not match."); return; }
    setLoading(true);
    const res = await fetch("/api/auth/reset", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, code, newPassword }),
    });
    setLoading(false);
    if (!res.ok) { const d = await res.json().catch(() => ({})); setError(d.error || "Reset failed."); return; }
    setDone(true);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-navy p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white p-8 shadow-2xl">
        <h1 className="mb-1 text-2xl font-bold tracking-tight text-brand-navy">Forgot your password?</h1>
        <p className="mb-6 text-sm text-brand-navy-light/60">
          We email you a 6-digit reset code. It expires in 15 minutes.
        </p>
        {done ? (
          <div className="space-y-4">
            <p className="text-sm text-brand-navy">Password updated. Sign in with your new password.</p>
            <a href="/login" className="block w-full rounded-lg bg-brand-violet px-4 py-2.5 text-center text-sm font-semibold text-white">Sign in</a>
          </div>
        ) : !sent ? (
          <form onSubmit={requestCode} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-brand-navy-light">Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                className={inputCls} placeholder="you@company.com" required autoComplete="email" />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button type="submit" disabled={loading}
              className="w-full rounded-lg bg-brand-violet px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
              {loading ? "Sending…" : "Email me a reset code"}
            </button>
          </form>
        ) : (
          <form onSubmit={reset} className="space-y-4">
            <p className="text-sm text-brand-navy-light/70">
              If an account exists for {email}, a reset code is on its way.
            </p>
            <div>
              <label className="mb-1 block text-sm font-medium text-brand-navy-light">Reset code</label>
              <input type="text" inputMode="numeric" autoComplete="one-time-code" value={code}
                onChange={(e) => setCode(e.target.value)} className={inputCls} placeholder="6-digit code" required />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-brand-navy-light">New password</label>
              <PasswordInput value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
                className={inputCls} placeholder="••••••••" required minLength={8}
                autoComplete="new-password" ariaLabel="New password" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-brand-navy-light">Confirm new password</label>
              <PasswordInput value={confirm} onChange={(e) => setConfirm(e.target.value)}
                className={inputCls} placeholder="••••••••" required minLength={8}
                autoComplete="new-password" ariaLabel="Confirm new password" />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button type="submit" disabled={loading}
              className="w-full rounded-lg bg-brand-violet px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
              {loading ? "Updating…" : "Set new password"}
            </button>
          </form>
        )}
        <p className="mt-4 text-center text-xs text-brand-navy-light/60">
          <a href="/login" className="font-medium text-brand-violet hover:underline">Back to sign in</a>
        </p>
      </div>
    </main>
  );
}
