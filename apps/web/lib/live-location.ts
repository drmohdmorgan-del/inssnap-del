/**
 * Live GPS for showings — consent-only, showing-window-only (2026-12-23).
 *
 * The rules this module enforces, in one place so every route shares them:
 *
 * - Only the broker and the prospect assigned to a showing may share a
 *   location, and only while the showing is CONFIRMED or IN_PROGRESS.
 *   That pair of states is the showing window; the platform records no
 *   separate appointment time, so the window opens at confirmation and
 *   closes when the showing completes.
 * - Sharing needs explicit consent from the person sharing. Seeing the
 *   other party needs consent from BOTH sides: the broker sees the
 *   prospect only when both consented to this showing, and the prospect
 *   sees the broker on the same terms. Management and the INSSNAPP
 *   admin see a participant only under the same both-sides consent.
 * - The resident is never tracked. No code path accepts, stores, or
 *   returns a resident location.
 * - Only the latest position is kept, one row per person per showing.
 *   Revoking consent deletes the row. A position older than 120 seconds
 *   is stale: it is shown as stale, with its age, and carries no ETA.
 * - ETA comes from the OSRM public router when it answers in time.
 *   When it does not, the ETA is a straight-line estimate with a road
 *   factor, and the source is labeled either way.
 */

export type LocationRole = "broker" | "prospect";

export interface LocationShare {
  showingId: string;
  organizationId: string;
  userId: string;
  role: LocationRole;
  latitude: number | null;
  longitude: number | null;
  accuracyM: number | null;
  consentedAt: string;
  updatedAt: string;
}

export interface ShowingWindowRef {
  id: string;
  organizationId: string;
  state: string;
  residentUserId: string;
  prospectUserId: string | null;
  brokerUserId: string | null;
}

export interface ViewerRef {
  userId: string;
  role: string;
  organizationId: string;
}

/** A position older than this is stale and carries no ETA. */
export const STALE_AFTER_MS = 120_000;

/** The showing window: location sharing exists only in these states. */
export const SHOWING_WINDOW_STATES = ["CONFIRMED", "IN_PROGRESS"] as const;

export function inShowingWindow(state: string): boolean {
  return (SHOWING_WINDOW_STATES as readonly string[]).includes(state);
}

/**
 * The location role this user holds on this showing, or null.
 * The resident always returns null — residents are never tracked.
 */
export function locationRoleFor(
  user: ViewerRef,
  showing: ShowingWindowRef,
): LocationRole | null {
  if (user.role === "broker" && showing.brokerUserId === user.userId) return "broker";
  if (user.role === "prospect" && showing.prospectUserId === user.userId) return "prospect";
  return null;
}

/** May this user share a location for this showing right now? */
export function canShareLocation(user: ViewerRef, showing: ShowingWindowRef): boolean {
  return inShowingWindow(showing.state) && locationRoleFor(user, showing) !== null;
}

function bothConsented(showing: ShowingWindowRef, shares: LocationShare[]): boolean {
  if (!showing.brokerUserId || !showing.prospectUserId) return false;
  const broker = shares.some(
    (s) => s.userId === showing.brokerUserId && s.role === "broker",
  );
  const prospect = shares.some(
    (s) => s.userId === showing.prospectUserId && s.role === "prospect",
  );
  return broker && prospect;
}

/**
 * Which shares this viewer may see for this showing.
 *
 * - Outside the window: none.
 * - Without consent from both sides: the viewer sees only their own
 *   share, so each party can confirm what they are sending.
 * - With consent from both sides: the broker and the prospect on this
 *   showing see each other; management in the same organization and
 *   the INSSNAPP admin see both. Everyone else, including the
 *   resident, sees no location at all.
 */
export function visibleShares(
  viewer: ViewerRef,
  showing: ShowingWindowRef,
  shares: LocationShare[],
): LocationShare[] {
  if (!inShowingWindow(showing.state)) return [];
  const own = shares.filter((s) => s.userId === viewer.userId);
  if (!bothConsented(showing, shares)) return own;
  const isParty = locationRoleFor(viewer, showing) !== null;
  const isOps =
    viewer.role === "inssnapp_admin" ||
    (viewer.role === "management" && viewer.organizationId === showing.organizationId);
  if (!isParty && !isOps) return own;
  // Defense in depth: a resident row can never be returned, even if one
  // somehow reached the store.
  return shares.filter(
    (s) =>
      (s.role === "broker" || s.role === "prospect") &&
      s.userId !== showing.residentUserId,
  );
}

export function isValidCoordinate(latitude: unknown, longitude: unknown): boolean {
  return (
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

export function shareAgeSeconds(share: LocationShare, nowMs: number): number {
  return Math.max(0, Math.round((nowMs - Date.parse(share.updatedAt)) / 1000));
}

export function isStale(share: LocationShare, nowMs: number): boolean {
  if (share.latitude === null || share.longitude === null) return true;
  return nowMs - Date.parse(share.updatedAt) > STALE_AFTER_MS;
}

// ---- ETA -------------------------------------------------------------------

export interface Eta {
  minutes: number;
  distanceKm: number;
  /** "osrm" = routed by OSRM. "estimate" = straight line with a road factor. */
  source: "osrm" | "estimate";
  /** Route line as [latitude, longitude] pairs, when the router gave one. */
  route: Array<[number, number]> | null;
}

const EARTH_RADIUS_KM = 6371;

export function haversineKm(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(toLat - fromLat);
  const dLng = toRad(toLng - fromLng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(fromLat)) * Math.cos(toRad(toLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

/**
 * Straight-line estimate: road distance is taken as 1.3 times the direct
 * distance, at an average city speed of 30 km/h. Labeled "estimate"
 * wherever it is shown, so nobody mistakes it for a routed time.
 */
export function estimateEta(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
): Eta {
  const directKm = haversineKm(fromLat, fromLng, toLat, toLng);
  const roadKm = directKm * 1.3;
  const minutes = Math.max(1, Math.round((roadKm / 30) * 60));
  return {
    minutes,
    distanceKm: Math.round(roadKm * 10) / 10,
    source: "estimate",
    route: [
      [fromLat, fromLng],
      [toLat, toLng],
    ],
  };
}

type FetchFn = (url: string, init?: { signal?: AbortSignal }) => Promise<{
  ok: boolean;
  json: () => Promise<unknown>;
}>;

// Small cache so a 5-second map poll does not call OSRM on every tick for
// a marker that has barely moved. Keyed on coordinates rounded to about
// 100 metres; entries live 20 seconds.
const etaCache = new Map<string, { at: number; eta: Eta }>();
const ETA_CACHE_MS = 20_000;
const OSRM_TIMEOUT_MS = 2_500;

/**
 * Routed ETA from the OSRM public demo router (free, no key), falling
 * back to the labeled estimate when OSRM is slow, unreachable, or
 * returns no route. The fallback is part of the contract: the caller
 * always gets an ETA, and the source always says where it came from.
 */
export async function routedEta(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
  fetchFn: FetchFn = fetch as unknown as FetchFn,
  nowMs: number = Date.now(),
): Promise<Eta> {
  const key = [fromLat, fromLng, toLat, toLng]
    .map((n) => n.toFixed(3))
    .join(",");
  const cached = etaCache.get(key);
  if (cached && nowMs - cached.at < ETA_CACHE_MS) return cached.eta;

  let eta: Eta | null = null;
  try {
    const url =
      `https://router.project-osrm.org/route/v1/driving/` +
      `${fromLng},${fromLat};${toLng},${toLat}` +
      `?overview=full&geometries=geojson`;
    const res = await fetchFn(url, {
      signal: AbortSignal.timeout(OSRM_TIMEOUT_MS),
    });
    if (res.ok) {
      const body = (await res.json()) as {
        routes?: Array<{
          duration?: number;
          distance?: number;
          geometry?: { coordinates?: Array<[number, number]> };
        }>;
      };
      const route = body.routes?.[0];
      if (route && typeof route.duration === "number" && typeof route.distance === "number") {
        const coords = route.geometry?.coordinates;
        eta = {
          minutes: Math.max(1, Math.round(route.duration / 60)),
          distanceKm: Math.round((route.distance / 1000) * 10) / 10,
          source: "osrm",
          route: Array.isArray(coords)
            ? coords.map(([lng, lat]) => [lat, lng] as [number, number])
            : null,
        };
      }
    }
  } catch {
    eta = null;
  }
  if (!eta) eta = estimateEta(fromLat, fromLng, toLat, toLng);
  etaCache.set(key, { at: nowMs, eta });
  return eta;
}

/** Test hook: the ETA cache must not leak between test cases. */
export function clearEtaCache(): void {
  etaCache.clear();
}
