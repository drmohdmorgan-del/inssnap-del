/**
 * Participant view for live showing location (2026-12-23).
 *
 * Turns stored consent shares into the payload the maps render: moving
 * markers with age, stale honesty, route, and a labeled ETA. Who sees
 * whom is decided by visibleShares() in live-location.ts; this module
 * only shapes what that decision already allowed.
 */

import { db } from "./db";
import {
  isStale,
  routedEta,
  shareAgeSeconds,
  visibleShares,
  type Eta,
  type LocationShare,
  type ShowingWindowRef,
  type ViewerRef,
} from "./live-location";

export interface ParticipantView {
  showingId: string;
  userId: string;
  role: "broker" | "prospect";
  name: string | null;
  latitude: number | null;
  longitude: number | null;
  accuracyM: number | null;
  updatedAt: string;
  ageSeconds: number;
  /** True when the position is older than 120 seconds or not sent yet. */
  stale: boolean;
  /** Null when stale, when no position was sent, or without a property pin. */
  eta: Eta | null;
}

export async function participantViews(
  viewer: ViewerRef,
  showing: ShowingWindowRef,
  property: { latitude: number | null; longitude: number | null } | null,
  nowMs: number = Date.now(),
): Promise<ParticipantView[]> {
  const shares = await db.locationShares.byShowing(showing.id);
  const visible = visibleShares(viewer, showing, shares);
  const views: ParticipantView[] = [];
  for (const share of visible) {
    views.push(await toView(share, property, nowMs));
  }
  return views;
}

async function toView(
  share: LocationShare,
  property: { latitude: number | null; longitude: number | null } | null,
  nowMs: number,
): Promise<ParticipantView> {
  const stale = isStale(share, nowMs);
  let eta: Eta | null = null;
  if (
    !stale &&
    share.latitude !== null &&
    share.longitude !== null &&
    property &&
    property.latitude !== null &&
    property.longitude !== null
  ) {
    eta = await routedEta(
      share.latitude,
      share.longitude,
      property.latitude,
      property.longitude,
    );
  }
  const user = await db.users.byId(share.userId);
  return {
    showingId: share.showingId,
    userId: share.userId,
    role: share.role,
    name: user?.fullName ?? null,
    latitude: share.latitude,
    longitude: share.longitude,
    accuracyM: share.accuracyM,
    updatedAt: new Date(share.updatedAt).toISOString(),
    ageSeconds: shareAgeSeconds(share, nowMs),
    stale,
    eta,
  };
}
