"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export type MapUnit = {
  id: string;
  label: string;
  eligible: boolean;
  residentAvailable: boolean;
  activeShowing: {
    id: string;
    state: string;
    prospectName: string | null;
    brokerName: string | null;
  } | null;
};

export type MapProperty = {
  id: string;
  name: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  organizationName: string;
  units: MapUnit[];
};

export type MapParticipant = {
  showingId: string;
  userId: string;
  role: "broker" | "prospect";
  name: string | null;
  latitude: number | null;
  longitude: number | null;
  accuracyM: number | null;
  updatedAt: string;
  ageSeconds: number;
  stale: boolean;
  eta: {
    minutes: number;
    distanceKm: number;
    source: "osrm" | "estimate";
    route: Array<[number, number]> | null;
  } | null;
};

const POLL_MS = 5000;

const STATE_LABEL: Record<string, string> = {
  REQUESTED: "Requested",
  RESIDENT_ACCEPTED: "Resident accepted",
  BROKER_GATE: "With broker",
  CONFIRMED: "Confirmed",
  IN_PROGRESS: "In progress",
};

type Locale = "en" | "es";

const STRINGS: Record<Locale, Record<string, string>> = {
  en: {
    available: "Available NOW",
    active: "Active showing",
    notAvailable: "Not available",
    live: "Live · updates every 5s",
    broker: "Broker",
    prospect: "Prospect",
    stale: "Stale",
    secondsAgo: "s ago",
    minutesAgo: "min ago",
    eta: "ETA",
    min: "min",
    km: "km",
    routed: "routed by OSRM",
    estimate: "estimate",
    noPosition: "Consented. Waiting for the first position.",
    fullscreen: "Full map",
    exitFullscreen: "Exit full map",
    unavailable:
      "The live map could not load. Check your connection and wait for the next update.",
    consentNote:
      "Broker and prospect markers appear only when both consented to share during a confirmed showing. Residents are never tracked.",
  },
  es: {
    available: "Disponible ahora",
    active: "Visita activa",
    notAvailable: "No disponible",
    live: "En vivo · se actualiza cada 5 s",
    broker: "Agente",
    prospect: "Interesado",
    stale: "Sin actualizar",
    secondsAgo: "s",
    minutesAgo: "min",
    eta: "Llegada estimada",
    min: "min",
    km: "km",
    routed: "ruta de OSRM",
    estimate: "estimación",
    noPosition: "Consentimiento dado. Esperando la primera ubicación.",
    fullscreen: "Mapa completo",
    exitFullscreen: "Salir del mapa completo",
    unavailable:
      "El mapa en vivo no pudo cargar. Revise su conexión y espere la próxima actualización.",
    consentNote:
      "Los marcadores del agente y del interesado aparecen solo cuando ambos aceptaron compartir su ubicación durante una visita confirmada. Los residentes nunca son rastreados.",
  },
};

function esc(s: string): string {
  return s.replace(/[&<>\"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/**
 * Live INSSNAPP map — Leaflet + OpenStreetMap tiles (free, no key).
 *
 * Polls /api/map every 5 seconds. Building pins show live unit status.
 * Broker and prospect markers move as new positions arrive, with the
 * route to the property and a labeled ETA, but only when both sides
 * consented to share during a confirmed showing. A position older than
 * 120 seconds is shown gray and stale, with its age and no ETA.
 * Residents are never tracked and never appear as markers.
 *
 * Full map: the ⛶ button, a double-click, or a double-tap. Drag, scroll
 * zoom, and pinch zoom work in both sizes.
 */
export function LiveMap({
  height = 480,
  interactive = true,
}: {
  height?: number;
  interactive?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const divRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const buildingLayerRef = useRef<L.LayerGroup | null>(null);
  const participantMarkersRef = useRef(new Map<string, L.Marker>());
  const routeLinesRef = useRef(new Map<string, L.Polyline>());
  const [failed, setFailed] = useState(false);
  const [participants, setParticipants] = useState<MapParticipant[]>([]);
  const [locale, setLocale] = useState<Locale>("en");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const localeRef = useRef<Locale>("en");
  localeRef.current = locale;
  const t = STRINGS[locale];

  function toggleFullscreen() {
    const wrap = wrapRef.current;
    if (!wrap) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    } else if (wrap.requestFullscreen) {
      void wrap.requestFullscreen().catch(() => undefined);
    }
  }

  useEffect(() => {
    function onFullscreenChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
      // Leaflet must re-measure after the container changes size.
      setTimeout(() => mapRef.current?.invalidateSize(), 60);
    }
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  useEffect(() => {
    if (!divRef.current || mapRef.current) return;

    const map = L.map(divRef.current, {
      zoomControl: interactive,
      attributionControl: true,
      dragging: interactive,
      scrollWheelZoom: interactive,
      touchZoom: interactive,
      doubleClickZoom: false, // double-click / double-tap opens the full map
      boxZoom: interactive,
      keyboard: interactive,
    }).setView([47.6062, -122.3321], 11); // default: Seattle pilot area
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    const buildings = L.layerGroup().addTo(map);
    mapRef.current = map;
    buildingLayerRef.current = buildings;

    map.on("dblclick", () => {
      if (interactive) toggleFullscreen();
    });

    let stopped = false;

    function buildingIcon(p: MapProperty): L.DivIcon {
      const hasActive = p.units.some((u) => u.activeShowing);
      const hasAvailable = p.units.some((u) => u.eligible && u.residentAvailable);
      const color = hasActive ? "#f59e0b" : hasAvailable ? "#10b981" : "#94a3b8";
      const activeCount = p.units.filter((u) => u.activeShowing).length;
      return L.divIcon({
        className: "",
        html: `<div style="position:relative">
          <div style="width:34px;height:34px;border-radius:50%;background:${color};border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;color:white;font-weight:800;font-size:13px">${p.units.length}</div>
          ${hasActive ? `<div style="position:absolute;top:-4px;right:-4px;width:16px;height:16px;border-radius:50%;background:#f59e0b;border:2px solid white;animation:inssnapp-ping 1.5s infinite"></div>` : ""}
          ${activeCount > 0 ? `<div style="position:absolute;bottom:-8px;left:50%;transform:translateX(-50%);background:#92400e;color:white;font-size:10px;font-weight:700;padding:1px 6px;border-radius:999px;white-space:nowrap">${activeCount} live</div>` : ""}
        </div>
        <style>@keyframes inssnapp-ping{0%{transform:scale(1);opacity:1}100%{transform:scale(1.8);opacity:0}}</style>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });
    }

    function participantIcon(participant: MapParticipant): L.DivIcon {
      const strings = STRINGS[localeRef.current];
      const label = participant.role === "broker" ? "B" : "P";
      const color = participant.stale
        ? "#94a3b8"
        : participant.role === "broker"
          ? "#7c3aed"
          : "#0284c7";
      const roleLabel = participant.role === "broker" ? strings.broker : strings.prospect;
      return L.divIcon({
        className: "",
        html: `<div style="text-align:center">
          <div style="width:30px;height:30px;margin:0 auto;border-radius:50%;background:${color};border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;color:white;font-weight:800;font-size:13px">${label}</div>
          <div style="margin-top:1px;background:white;border:1px solid #e2e8f0;color:#334155;font-size:10px;font-weight:700;padding:0 5px;border-radius:999px;white-space:nowrap">${esc(roleLabel)}${participant.stale ? ` · ${esc(strings.stale)}` : ""}</div>
        </div>`,
        iconSize: [30, 44],
        iconAnchor: [15, 15],
      });
    }

    function unitDot(u: MapUnit): string {
      if (u.activeShowing) return "#f59e0b";
      if (u.eligible && u.residentAvailable) return "#10b981";
      return "#cbd5e1";
    }

    function popupHtml(p: MapProperty): string {
      const rows = p.units
        .map((u) => {
          const status = u.activeShowing
            ? `${STATE_LABEL[u.activeShowing.state] ?? u.activeShowing.state}${u.activeShowing.prospectName ? ` · ${esc(u.activeShowing.prospectName)}` : ""}${u.activeShowing.brokerName ? ` · broker ${esc(u.activeShowing.brokerName)}` : ""}`
            : u.eligible && u.residentAvailable
              ? "Available NOW"
              : "Not available";
          return `<div style="display:flex;align-items:center;gap:6px;padding:2px 0;font-size:12px">
            <span style="width:10px;height:10px;border-radius:50%;background:${unitDot(u)};flex-shrink:0"></span>
            <span><b>Unit ${esc(u.label)}</b> — ${status}</span></div>`;
        })
        .join("");
      return `<div style="min-width:220px;max-width:280px">
        <b style="font-size:14px">${esc(p.name)}</b><br/>
        <span style="font-size:11px;color:#64748b">${esc(p.address)}</span>
        <div style="margin-top:6px">${rows || '<span style="font-size:12px;color:#94a3b8">No units</span>'}</div>
      </div>`;
    }

    function animateMarker(marker: L.Marker, to: L.LatLng) {
      const from = marker.getLatLng();
      if (from.equals(to)) return;
      const start = performance.now();
      const durationMs = 900;
      function step(now: number) {
        const k = Math.min(1, (now - start) / durationMs);
        marker.setLatLng([
          from.lat + (to.lat - from.lat) * k,
          from.lng + (to.lng - from.lng) * k,
        ]);
        if (k < 1 && !stopped) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    function syncParticipants(list: MapParticipant[]) {
      const seen = new Set<string>();
      for (const participant of list) {
        if (participant.latitude === null || participant.longitude === null) continue;
        const key = `${participant.showingId}:${participant.userId}`;
        seen.add(key);
        const position = L.latLng(participant.latitude, participant.longitude);
        const existing = participantMarkersRef.current.get(key);
        if (existing) {
          existing.setIcon(participantIcon(participant));
          animateMarker(existing, position);
        } else {
          const marker = L.marker(position, {
            icon: participantIcon(participant),
            interactive,
            zIndexOffset: 1000,
          }).addTo(map);
          participantMarkersRef.current.set(key, marker);
        }
        const route = participant.eta?.route;
        const existingLine = routeLinesRef.current.get(key);
        if (route && route.length > 1 && !participant.stale) {
          const latLngs = route.map(([lat, lng]) => L.latLng(lat, lng));
          if (existingLine) {
            existingLine.setLatLngs(latLngs);
          } else {
            const line = L.polyline(latLngs, {
              color: participant.role === "broker" ? "#7c3aed" : "#0284c7",
              weight: 4,
              opacity: 0.75,
              dashArray: participant.eta?.source === "estimate" ? "6 8" : undefined,
            }).addTo(map);
            routeLinesRef.current.set(key, line);
          }
        } else if (existingLine) {
          existingLine.remove();
          routeLinesRef.current.delete(key);
        }
      }
      // A marker whose consent ended, or whose window closed, leaves the map.
      for (const [key, marker] of participantMarkersRef.current) {
        if (!seen.has(key)) {
          marker.remove();
          participantMarkersRef.current.delete(key);
        }
      }
      for (const [key, line] of routeLinesRef.current) {
        if (!seen.has(key)) {
          line.remove();
          routeLinesRef.current.delete(key);
        }
      }
    }

    async function refresh() {
      try {
        const res = await fetch("/api/map");
        if (!res.ok) {
          setFailed(true);
          return;
        }
        setFailed(false);
        const data = (await res.json()) as {
          properties: MapProperty[];
          participants?: MapParticipant[];
        };
        const layers = buildingLayerRef.current;
        if (!layers) return;
        layers.clearLayers();

        const located = data.properties.filter(
          (p) => typeof p.latitude === "number" && typeof p.longitude === "number",
        );
        const bounds: L.LatLngExpression[] = [];
        located.forEach((p) => {
          const lat = p.latitude as number;
          const lng = p.longitude as number;
          bounds.push([lat, lng]);
          L.marker([lat, lng], { icon: buildingIcon(p), interactive })
            .bindPopup(popupHtml(p))
            .addTo(layers);
        });

        const list = data.participants ?? [];
        setParticipants(list);
        syncParticipants(list);
        for (const participant of list) {
          if (participant.latitude !== null && participant.longitude !== null) {
            bounds.push([participant.latitude, participant.longitude]);
          }
        }

        // Fit on first load only — don't yank the view on every poll.
        const currentMap = mapRef.current;
        if (currentMap && bounds.length > 0 && !(currentMap as unknown as { __fitted?: boolean }).__fitted) {
          (currentMap as unknown as { __fitted?: boolean }).__fitted = true;
          currentMap.fitBounds(L.latLngBounds(bounds), { padding: [30, 30], maxZoom: 14 });
        }
      } catch {
        // Poll again next interval; the map keeps its last state.
      }
    }

    refresh();
    const timer = setInterval(() => {
      if (!stopped) refresh();
    }, POLL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
      participantMarkersRef.current.clear();
      routeLinesRef.current.clear();
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interactive]);

  function ageLabel(participant: MapParticipant): string {
    if (participant.ageSeconds < 60) return `${participant.ageSeconds}${t.secondsAgo}`;
    return `${Math.round(participant.ageSeconds / 60)} ${t.minutesAgo}`;
  }

  return (
    <div ref={wrapRef} className={isFullscreen ? "flex h-full flex-col bg-white p-3" : undefined}>
      {failed && (
        <p className="mb-2 rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-500">
          {t.unavailable}
        </p>
      )}
      <div className="relative" style={isFullscreen ? { flex: 1 } : undefined}>
        <div
          ref={divRef}
          style={{
            height: isFullscreen ? "100%" : height,
            width: "100%",
            borderRadius: 12,
            zIndex: 0,
          }}
        />
        {interactive && (
          <div className="absolute right-3 top-3 z-[500] flex gap-2">
            <button
              type="button"
              onClick={() => setLocale(locale === "en" ? "es" : "en")}
              className="min-h-[40px] rounded-lg bg-white px-3 text-xs font-bold text-slate-700 shadow"
              aria-label={locale === "en" ? "Ver en español" : "View in English"}
            >
              {locale === "en" ? "ES" : "EN"}
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="flex min-h-[40px] min-w-[44px] items-center justify-center rounded-lg bg-white text-lg font-bold text-slate-700 shadow"
              aria-label={isFullscreen ? t.exitFullscreen : t.fullscreen}
              title={isFullscreen ? t.exitFullscreen : t.fullscreen}
            >
              ⛶
            </button>
          </div>
        )}
      </div>
      {participants.length > 0 && (
        <ul className="mt-2 space-y-1">
          {participants.map((participant) => (
            <li
              key={`${participant.showingId}:${participant.userId}`}
              className="flex flex-wrap items-center gap-x-2 text-xs text-slate-600"
            >
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{
                  background: participant.stale
                    ? "#94a3b8"
                    : participant.role === "broker"
                      ? "#7c3aed"
                      : "#0284c7",
                }}
              />
              <span className="font-semibold text-slate-800">
                {participant.role === "broker" ? t.broker : t.prospect}
                {participant.name ? ` · ${participant.name}` : ""}
              </span>
              {participant.latitude === null ? (
                <span>{t.noPosition}</span>
              ) : participant.stale ? (
                <span>
                  {t.stale} · {ageLabel(participant)}
                </span>
              ) : (
                <span>
                  {ageLabel(participant)}
                  {participant.eta
                    ? ` · ${t.eta} ${participant.eta.minutes} ${t.min} · ${participant.eta.distanceKm} ${t.km} · ${
                        participant.eta.source === "osrm" ? t.routed : t.estimate
                      }`
                    : ""}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" /> {t.available}
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-500" /> {t.active}
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-slate-300" /> {t.notAvailable}
        </span>
        <span className="ml-auto">{t.live}</span>
      </div>
      <p className="mt-1 text-[11px] text-slate-400">{t.consentNote}</p>
    </div>
  );
}
