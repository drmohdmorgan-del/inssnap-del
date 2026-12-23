import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, unauthorized, forbidden } from "../../../../../lib/auth-helpers";
import { db } from "../../../../../lib/db";
import {
  canShareLocation,
  inShowingWindow,
  isValidCoordinate,
  locationRoleFor,
} from "../../../../../lib/live-location";
import { participantViews } from "../../../../../lib/location-view";

/**
 * Live location for one showing — consent-only, window-only (2026-12-23).
 *
 * GET    Who the caller may see on this showing, with age, stale flag,
 *        route, and labeled ETA. The broker and the prospect see each
 *        other only when both consented. Management and the INSSNAPP
 *        admin are under the same both-sides rule. The resident sees
 *        no location data, ever.
 * POST   { consent: true } records explicit consent to share.
 *        { latitude, longitude, accuracyM? } sends the latest position
 *        and requires consent first. Only the broker or the prospect
 *        assigned to this showing may post, and only while the showing
 *        is CONFIRMED or IN_PROGRESS.
 * DELETE Revokes consent and deletes the stored position at once.
 */

async function loadShowing(id: string) {
  const showing = await db.showings.get(id);
  if (!showing) return null;
  const unit = await db.units.byId(showing.unitId);
  const property = unit ? await db.properties.byId(unit.propertyId) : null;
  return { showing, property };
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser(req);
  if (!user) return unauthorized();
  const { id } = await params;
  const loaded = await loadShowing(id);
  if (!loaded) return NextResponse.json({ error: "Showing not found." }, { status: 404 });
  const { showing, property } = loaded;

  const viewer = { userId: user.userId, role: user.role, organizationId: user.organizationId };
  const isParty = locationRoleFor(viewer, showing) !== null;
  const isOps =
    user.role === "inssnapp_admin" ||
    (user.role === "management" && user.organizationId === showing.organizationId);
  if (!isParty && !isOps) return forbidden();

  const participants = await participantViews(viewer, showing, property);
  return NextResponse.json({
    showingId: showing.id,
    state: showing.state,
    windowOpen: inShowingWindow(showing.state),
    property: property
      ? {
          id: property.id,
          name: property.name,
          latitude: property.latitude,
          longitude: property.longitude,
        }
      : null,
    participants,
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser(req);
  if (!user) return unauthorized();
  const { id } = await params;
  const loaded = await loadShowing(id);
  if (!loaded) return NextResponse.json({ error: "Showing not found." }, { status: 404 });
  const { showing } = loaded;

  const viewer = { userId: user.userId, role: user.role, organizationId: user.organizationId };
  const role = locationRoleFor(viewer, showing);
  if (!role) {
    // Includes the resident: residents are never tracked.
    return NextResponse.json(
      { error: "Only the broker or prospect assigned to this showing can share a location." },
      { status: 403 },
    );
  }
  if (!canShareLocation(viewer, showing)) {
    return NextResponse.json(
      {
        error:
          "Location sharing opens when the showing is confirmed and closes when it completes.",
      },
      { status: 409 },
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    consent?: unknown;
    latitude?: unknown;
    longitude?: unknown;
    accuracyM?: unknown;
  };

  if (body.consent === true) {
    const share = await db.locationShares.consent({
      showingId: showing.id,
      organizationId: showing.organizationId,
      userId: user.userId,
      role,
    });
    return NextResponse.json({ ok: true, consentedAt: share.consentedAt });
  }

  if (!isValidCoordinate(body.latitude, body.longitude)) {
    return NextResponse.json(
      { error: "Send consent first, then a valid latitude and longitude." },
      { status: 400 },
    );
  }
  const accuracyM =
    typeof body.accuracyM === "number" && Number.isFinite(body.accuracyM) && body.accuracyM >= 0
      ? body.accuracyM
      : null;
  const updated = await db.locationShares.setPosition(
    showing.id,
    user.userId,
    body.latitude as number,
    body.longitude as number,
    accuracyM,
  );
  if (!updated) {
    return NextResponse.json(
      { error: "Consent is required before a position can be shared." },
      { status: 409 },
    );
  }
  return NextResponse.json({ ok: true, updatedAt: updated.updatedAt });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser(req);
  if (!user) return unauthorized();
  const { id } = await params;
  // Revoking is always allowed for the person who shared, in any state:
  // stopping must never depend on the showing window.
  await db.locationShares.remove(id, user.userId);
  return NextResponse.json({ ok: true });
}
