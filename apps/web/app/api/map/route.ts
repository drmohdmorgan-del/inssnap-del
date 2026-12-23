import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "../../../lib/auth-helpers";
import { db } from "../../../lib/db";
import { isPrivileged } from "@inssnapp/auth";
import type { Showing } from "@inssnapp/engine";
import { participantViews, type ParticipantView } from "../../../lib/location-view";

/**
 * Live map data — one call for the whole map, scoped by role.
 *
 * GET /api/map — polls every few seconds; no new paid services.
 * - Signed-out and resident: public-safe subset (building locations and
 *   live unit counts; no addresses, no people, no tracking data).
 *   Residents are never tracked and never receive location data.
 * - Broker and prospect: only the property and unit of their own
 *   active showing, plus live participant markers when both sides
 *   consented to share for that showing.
 * - Management: own organization, full detail. INSSNAPP admin: all
 *   organizations. Participant markers appear for operations only
 *   under the same both-sides consent.
 */
const ACTIVE_STATES = ["REQUESTED", "RESIDENT_ACCEPTED", "BROKER_GATE", "CONFIRMED", "IN_PROGRESS"];

type MapProperty = {
  id: string;
  name: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  organizationName: string;
  units: Array<{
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
  }>;
};

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  const publicView = !user || user.role === "resident";
  const partyView = !!user && (user.role === "broker" || user.role === "prospect");

  const orgIds =
    !user || user.role === "inssnapp_admin"
      ? (await db.orgs.list()).map((o) => o.id)
      : [user.organizationId];
  const orgNames = new Map((await db.orgs.list()).map((o) => [o.id, o.name]));

  const properties: MapProperty[] = [];
  const participants: ParticipantView[] = [];

  for (const orgId of orgIds) {
    const [props, units, showings] = await Promise.all([
      db.properties.byOrg(orgId),
      db.units.byOrg(orgId),
      db.showings.list(orgId) as Promise<Showing[]>,
    ]);
    const activeByUnit = new Map<string, Showing>();
    for (const s of showings) {
      if (ACTIVE_STATES.includes(s.state) && !activeByUnit.has(s.unitId)) {
        activeByUnit.set(s.unitId, s);
      }
    }

    if (partyView && user) {
      // Own active showings only: the broker or prospect sees the
      // property they are headed to, and nobody else's showing.
      const own = showings.filter(
        (s) =>
          ACTIVE_STATES.includes(s.state) &&
          (s.brokerUserId === user.userId || s.prospectUserId === user.userId),
      );
      const seenProperties = new Set<string>();
      for (const s of own) {
        const unit = units.find((u) => u.id === s.unitId);
        const property = unit ? props.find((p) => p.id === unit.propertyId) : undefined;
        if (!unit || !property) continue;
        if (!seenProperties.has(property.id)) {
          seenProperties.add(property.id);
          properties.push({
            id: property.id,
            name: property.name,
            address: property.address,
            latitude: property.latitude,
            longitude: property.longitude,
            organizationName: orgNames.get(property.organizationId) ?? "",
            units: [
              {
                id: unit.id,
                label: unit.label,
                eligible: unit.eligible,
                residentAvailable: unit.residentAvailable,
                activeShowing: {
                  id: s.id,
                  state: s.state,
                  prospectName: null,
                  brokerName: null,
                },
              },
            ],
          });
        }
        participants.push(
          ...(await participantViews(
            { userId: user.userId, role: user.role, organizationId: user.organizationId },
            s,
            property,
          )),
        );
      }
      continue;
    }

    // Batch-resolve names for active showings (operations view only).
    const names = new Map<string, string>();
    if (!publicView) {
      const userIds = new Set<string>();
      for (const s of activeByUnit.values()) {
        if (s.prospectUserId) userIds.add(s.prospectUserId);
        if (s.brokerUserId) userIds.add(s.brokerUserId);
      }
      for (const uid of userIds) {
        const u = await db.users.byId(uid);
        if (u) names.set(uid, u.fullName);
      }
    }

    for (const p of props) {
      const propUnits = units.filter((u) => u.propertyId === p.id);
      if (publicView) {
        // Public-safe: locations and live counts only. No people, no
        // addresses, no tracking data — for signed-out visitors and
        // for residents alike.
        properties.push({
          id: p.id,
          name: p.name,
          address: "",
          latitude: p.latitude,
          longitude: p.longitude,
          organizationName: "",
          units: propUnits.map((u) => ({
            id: u.id,
            label: u.label,
            eligible: u.eligible,
            residentAvailable: u.residentAvailable,
            activeShowing: activeByUnit.has(u.id)
              ? { id: "active", state: "IN_PROGRESS", prospectName: null, brokerName: null }
              : null,
          })),
        });
        continue;
      }
      properties.push({
        id: p.id,
        name: p.name,
        address: p.address,
        latitude: p.latitude,
        longitude: p.longitude,
        organizationName: orgNames.get(p.organizationId) ?? "—",
        units: propUnits.map((u) => {
          const s = activeByUnit.get(u.id) ?? null;
          return {
            id: u.id,
            label: u.label,
            eligible: u.eligible,
            residentAvailable: u.residentAvailable,
            activeShowing: s
              ? {
                  id: s.id,
                  state: s.state,
                  prospectName: s.prospectUserId ? (names.get(s.prospectUserId) ?? null) : null,
                  brokerName: s.brokerUserId ? (names.get(s.brokerUserId) ?? null) : null,
                }
              : null,
          };
        }),
      });

      // Operations participant markers: both-sides consent only,
      // enforced inside participantViews.
      if (user && isPrivileged(user.role)) {
        for (const u of propUnits) {
          const s = activeByUnit.get(u.id);
          if (!s) continue;
          participants.push(
            ...(await participantViews(
              { userId: user.userId, role: user.role, organizationId: user.organizationId },
              s,
              p,
            )),
          );
        }
      }
    }
  }

  return NextResponse.json({ properties, participants });
}
