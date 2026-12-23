"use client";

/**
 * Consent and sharing controls for live showing location (2026-12-23).
 *
 * Shown only to the broker and the prospect on a confirmed showing.
 * Nothing is sent until the person taps the consent button and the
 * browser grants location permission. Positions go out at most every
 * five seconds while this panel is open, and stopping deletes the
 * stored position on the server at once. The resident never sees this
 * panel and is never tracked.
 */

import { useEffect, useRef, useState } from "react";
import { LiveMap } from "./LiveMapDynamic";

type Locale = "en" | "es";

const STRINGS: Record<Locale, Record<string, string>> = {
  en: {
    title: "Live location for this showing",
    body: "Share your location only for this showing, only while it is confirmed or in progress. The other party sees you only if they also consented. Stopping deletes your stored position right away. The resident is never tracked.",
    share: "I consent — share my location",
    sharing: "Sharing your location for this showing.",
    stop: "Stop sharing",
    denied: "Location permission was denied, so nothing is being shared.",
    unsupported: "This browser cannot share a location.",
    failed: "Sharing could not start. Check your connection and try again.",
    waiting: "Waiting for your first position…",
  },
  es: {
    title: "Ubicación en vivo para esta visita",
    body: "Comparta su ubicación solo para esta visita, solo mientras esté confirmada o en curso. La otra parte lo verá solo si también dio su consentimiento. Al detener, su ubicación guardada se elimina de inmediato. El residente nunca es rastreado.",
    share: "Doy mi consentimiento — compartir mi ubicación",
    sharing: "Compartiendo su ubicación para esta visita.",
    stop: "Dejar de compartir",
    denied: "El permiso de ubicación fue denegado, así que no se comparte nada.",
    unsupported: "Este navegador no puede compartir una ubicación.",
    failed: "No se pudo iniciar. Revise su conexión e inténtelo de nuevo.",
    waiting: "Esperando su primera ubicación…",
  },
};

const SEND_EVERY_MS = 5000;

export function ShowingLocationPanel({ showingId }: { showingId: string }) {
  const [locale, setLocale] = useState<Locale>("en");
  const [sharing, setSharing] = useState(false);
  const [hasPosition, setHasPosition] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const watchRef = useRef<number | null>(null);
  const lastSentRef = useRef(0);
  const t = STRINGS[locale];

  function stopWatch() {
    if (watchRef.current !== null && "geolocation" in navigator) {
      navigator.geolocation.clearWatch(watchRef.current);
    }
    watchRef.current = null;
  }

  // Leaving the page stops the watch. The stored position then goes
  // stale on its own within 120 seconds and is shown as stale.
  useEffect(() => stopWatch, []);

  async function startSharing() {
    setError(null);
    if (!("geolocation" in navigator)) {
      setError(t.unsupported);
      return;
    }
    setBusy(true);
    try {
      const consentRes = await fetch(
        `/api/showings/${encodeURIComponent(showingId)}/location`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ consent: true }),
        },
      );
      if (!consentRes.ok) {
        const data = (await consentRes.json().catch(() => ({}))) as { error?: string };
        setError(data.error || t.failed);
        return;
      }
      setSharing(true);
      watchRef.current = navigator.geolocation.watchPosition(
        (position) => {
          setHasPosition(true);
          const now = Date.now();
          if (now - lastSentRef.current < SEND_EVERY_MS) return;
          lastSentRef.current = now;
          void fetch(`/api/showings/${encodeURIComponent(showingId)}/location`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracyM: position.coords.accuracy,
            }),
          }).catch(() => undefined);
        },
        () => {
          setError(t.denied);
          void stopSharing();
        },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
      );
    } catch {
      setError(t.failed);
    } finally {
      setBusy(false);
    }
  }

  async function stopSharing() {
    stopWatch();
    setSharing(false);
    setHasPosition(false);
    await fetch(`/api/showings/${encodeURIComponent(showingId)}/location`, {
      method: "DELETE",
    }).catch(() => undefined);
  }

  return (
    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-sm font-bold text-slate-900">{t.title}</h4>
        <button
          type="button"
          onClick={() => setLocale(locale === "en" ? "es" : "en")}
          className="min-h-[36px] rounded-lg bg-white px-2.5 text-xs font-bold text-slate-700 shadow-sm"
          aria-label={locale === "en" ? "Ver en español" : "View in English"}
        >
          {locale === "en" ? "ES" : "EN"}
        </button>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">{t.body}</p>
      {error && <p className="mt-2 text-xs font-semibold text-red-700">{error}</p>}
      {sharing ? (
        <>
          <p className="mt-2 text-xs font-semibold text-emerald-700">
            {hasPosition ? t.sharing : t.waiting}
          </p>
          <button
            type="button"
            onClick={() => void stopSharing()}
            className="mt-2 min-h-[44px] w-full rounded-xl bg-red-600 px-4 text-sm font-bold text-white"
          >
            {t.stop}
          </button>
        </>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => void startSharing()}
          className="mt-2 min-h-[44px] w-full rounded-xl bg-brand-violet px-4 text-sm font-bold text-white disabled:opacity-50"
        >
          {t.share}
        </button>
      )}
      <div className="mt-3">
        <LiveMap height={300} />
      </div>
    </div>
  );
}
