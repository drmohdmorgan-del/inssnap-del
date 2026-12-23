/**
 * Live GPS for showings (2026-12-23) — consent-only, window-only.
 *
 * Pure-rule tests pin who may share and who may see whom. Route tests
 * drive the real handlers on the in-memory store with synthetic demo
 * accounts: resident never tracked, both-sides consent before either
 * party is seen, stale positions carry no ETA, /api/map scoped by
 * role, and revoking deletes the stored position.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { NextRequest, NextResponse } from "next/server";

import {
  canShareLocation,
  clearEtaCache,
  estimateEta,
  isStale,
  locationRoleFor,
  routedEta,
  visibleShares,
  type LocationShare,
  type ShowingWindowRef,
} from "../lib/live-location";
import { store } from "../lib/store";
import { POST as loginPOST } from "../app/api/auth/login/route";
import { POST as requestPOST } from "../app/api/showings/request/route";
import { POST as residentAcceptPOST } from "../app/api/showings/[id]/resident/accept/route";
import { POST as brokerAssignPOST } from "../app/api/showings/[id]/broker/assign/route";
import { POST as brokerAcceptPOST } from "../app/api/showings/[id]/broker/accept/route";
import { POST as checkInPOST } from "../app/api/showings/[id]/check-in/route";
import { POST as completePOST } from "../app/api/showings/[id]/complete/route";
import {
  GET as locationGET,
  POST as locationPOST,
  DELETE as locationDELETE,
} from "../app/api/showings/[id]/location/route";
import { GET as mapGET } from "../app/api/map/route";

const describeMem = describe.skipIf(!!process.env.DATABASE_URL);

const showing: ShowingWindowRef = {
  id: "sh_1",
  organizationId: "org_1",
  state: "CONFIRMED",
  residentUserId: "u_resident",
  prospectUserId: "u_prospect",
  brokerUserId: "u_broker",
};

function share(role: "broker" | "prospect", updatedAt = new Date().toISOString()): LocationShare {
  return {
    showingId: "sh_1",
    organizationId: "org_1",
    userId: role === "broker" ? "u_broker" : "u_prospect",
    role,
    latitude: 47.61,
    longitude: -122.33,
    accuracyM: 10,
    consentedAt: updatedAt,
    updatedAt,
  };
}

const broker = { userId: "u_broker", role: "broker", organizationId: "org_1" };
const prospect = { userId: "u_prospect", role: "prospect", organizationId: "org_1" };
const resident = { userId: "u_resident", role: "resident", organizationId: "org_1" };
const manager = { userId: "u_mgmt", role: "management", organizationId: "org_1" };
const otherManager = { userId: "u_mgmt2", role: "management", organizationId: "org_2" };
const admin = { userId: "u_admin", role: "inssnapp_admin", organizationId: "org_1" };
const strangerBroker = { userId: "u_other_broker", role: "broker", organizationId: "org_1" };

describe("live location rules", () => {
  it("only the assigned broker and prospect may share, only in the window", () => {
    expect(canShareLocation(broker, showing)).toBe(true);
    expect(canShareLocation(prospect, showing)).toBe(true);
    expect(canShareLocation(broker, { ...showing, state: "IN_PROGRESS" })).toBe(true);
    for (const state of ["REQUESTED", "RESIDENT_ACCEPTED", "BROKER_GATE", "COMPLETED", "OUTCOME"]) {
      expect(canShareLocation(broker, { ...showing, state })).toBe(false);
      expect(canShareLocation(prospect, { ...showing, state })).toBe(false);
    }
    expect(canShareLocation(strangerBroker, showing)).toBe(false);
    expect(canShareLocation(manager, showing)).toBe(false);
  });

  it("the resident is never tracked", () => {
    expect(locationRoleFor(resident, showing)).toBeNull();
    expect(canShareLocation(resident, showing)).toBe(false);
    const both = [share("broker"), share("prospect")];
    expect(visibleShares(resident, showing, both)).toEqual([]);
    // Even a forged resident row in the store is never returned.
    const forged = {
      ...share("broker"),
      userId: "u_resident",
      role: "broker" as const,
    };
    const visible = visibleShares(manager, showing, [...both, forged]);
    expect(visible.some((s) => s.userId === "u_resident")).toBe(false);
  });

  it("each party is seen only when both sides consented", () => {
    const brokerOnly = [share("broker")];
    expect(visibleShares(prospect, showing, brokerOnly)).toEqual([]);
    expect(visibleShares(broker, showing, brokerOnly)).toHaveLength(1); // own share
    expect(visibleShares(manager, showing, brokerOnly)).toEqual([]);
    expect(visibleShares(admin, showing, brokerOnly)).toEqual([]);

    const both = [share("broker"), share("prospect")];
    expect(visibleShares(broker, showing, both)).toHaveLength(2);
    expect(visibleShares(prospect, showing, both)).toHaveLength(2);
    expect(visibleShares(manager, showing, both)).toHaveLength(2);
    expect(visibleShares(admin, showing, both)).toHaveLength(2);
    expect(visibleShares(otherManager, showing, both)).toEqual([]);
    expect(visibleShares(strangerBroker, showing, both)).toEqual([]);
  });

  it("nothing is visible outside the showing window", () => {
    const both = [share("broker"), share("prospect")];
    for (const state of ["REQUESTED", "COMPLETED", "OUTCOME"]) {
      expect(visibleShares(broker, { ...showing, state }, both)).toEqual([]);
      expect(visibleShares(manager, { ...showing, state }, both)).toEqual([]);
    }
  });

  it("a position older than 120 seconds is stale", () => {
    const now = Date.now();
    expect(isStale(share("broker", new Date(now - 119_000).toISOString()), now)).toBe(false);
    expect(isStale(share("broker", new Date(now - 121_000).toISOString()), now)).toBe(true);
    expect(isStale({ ...share("broker"), latitude: null }, now)).toBe(true);
  });

  it("ETA is labeled: OSRM when routed, estimate when not", async () => {
    clearEtaCache();
    const routed = await routedEta(47.61, -122.33, 47.6062, -122.3321, async () => ({
      ok: true,
      json: async () => ({
        routes: [
          {
            duration: 600,
            distance: 3200,
            geometry: { coordinates: [[-122.33, 47.61], [-122.3321, 47.6062]] },
          },
        ],
      }),
    }));
    expect(routed.source).toBe("osrm");
    expect(routed.minutes).toBe(10);
    expect(routed.distanceKm).toBe(3.2);
    expect(routed.route).toEqual([
      [47.61, -122.33],
      [47.6062, -122.3321],
    ]);

    clearEtaCache();
    const fallback = await routedEta(47.61, -122.33, 47.6062, -122.3321, async () => {
      throw new Error("offline");
    });
    expect(fallback.source).toBe("estimate");
    expect(fallback.minutes).toBeGreaterThanOrEqual(1);

    const direct = estimateEta(47.6062, -122.3321, 47.6062, -122.3321);
    expect(direct.source).toBe("estimate");
    expect(direct.distanceKm).toBe(0);
  });
});

// ---- Route tests -----------------------------------------------------------

type Handler = (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => Promise<NextResponse>;

async function loginAs(email: string): Promise<string> {
  const req = new NextRequest("http://localhost/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "pw" }),
  });
  const res = await loginPOST(req);
  expect(res.status, `login as ${email}`).toBe(200);
  return (res.headers.get("set-cookie") ?? "").split(";")[0];
}

async function call(
  handler: Handler,
  showingId: string,
  cookie: string,
  body: unknown = {},
  method = "POST",
): Promise<{ status: number; json: any }> {
  const req = new NextRequest(`http://localhost/api/showings/${showingId}/location`, {
    method,
    headers: { "Content-Type": "application/json", cookie },
    body: method === "GET" || method === "DELETE" ? undefined : JSON.stringify(body),
  });
  const res = await handler(req, { params: Promise.resolve({ id: showingId }) });
  return { status: res.status, json: await res.json().catch(() => null) };
}

describeMem("live location routes (in-memory path)", () => {
  it("consent-only sharing, both-sides visibility, stale honesty, role-scoped map", async () => {
    const prospectCookie = await loginAs("prospect@inssnapp.demo");
    const residentCookie = await loginAs("resident@inssnapp.demo");
    const managerCookie = await loginAs("manager@inssnapp.demo");
    const brokerCookie = await loginAs("broker@inssnapp.demo");
    const prospect2Cookie = await loginAs("prospect2@inssnapp.demo");

    // Build a CONFIRMED showing with the demo broker on unit_1 (The Alder).
    const createdReq = new NextRequest("http://localhost/api/showings/request", {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: prospectCookie },
      body: JSON.stringify({ unitId: "unit_1", idempotencyKey: "gps-req-1" }),
    });
    const createdRes = await requestPOST(createdReq);
    expect(createdRes.status).toBe(201);
    const id = (await createdRes.json()).showing.id as string;

    // Before confirmation the window is closed.
    const early = await call(locationPOST, id, prospectCookie, { consent: true });
    expect(early.status).toBe(409);

    await call(residentAcceptPOST as Handler, id, residentCookie, {});
    await call(brokerAssignPOST as Handler, id, managerCookie, { brokerUserId: "u_broker" });
    const accepted = await call(brokerAcceptPOST as Handler, id, brokerCookie, {});
    expect(accepted.json.showing.state).toBe("CONFIRMED");

    // The resident can never share and never sees location data.
    const residentShare = await call(locationPOST, id, residentCookie, { consent: true });
    expect(residentShare.status).toBe(403);
    const residentView = await call(locationGET, id, residentCookie, {}, "GET");
    expect(residentView.status).toBe(403);

    // A position without consent is refused.
    const noConsent = await call(locationPOST, id, brokerCookie, {
      latitude: 47.62,
      longitude: -122.34,
    });
    expect(noConsent.status).toBe(409);

    // Broker consents and sends a synthetic position near the property.
    expect((await call(locationPOST, id, brokerCookie, { consent: true })).status).toBe(200);
    expect(
      (await call(locationPOST, id, brokerCookie, { latitude: 47.62, longitude: -122.34, accuracyM: 8 })).status,
    ).toBe(200);

    // One-sided consent: the prospect and management see nobody.
    const prospectEarly = await call(locationGET, id, prospectCookie, {}, "GET");
    expect(prospectEarly.json.participants).toEqual([]);
    const managerEarly = await call(locationGET, id, managerCookie, {}, "GET");
    expect(managerEarly.json.participants).toEqual([]);

    // Prospect consents and sends a synthetic position.
    expect((await call(locationPOST, id, prospectCookie, { consent: true })).status).toBe(200);
    expect(
      (await call(locationPOST, id, prospectCookie, { latitude: 47.6, longitude: -122.32, accuracyM: 12 })).status,
    ).toBe(200);

    // Both sides consented: each sees both markers with a labeled ETA.
    const brokerView = await call(locationGET, id, brokerCookie, {}, "GET");
    expect(brokerView.json.windowOpen).toBe(true);
    expect(brokerView.json.participants).toHaveLength(2);
    for (const participant of brokerView.json.participants) {
      expect(participant.stale).toBe(false);
      expect(participant.eta).not.toBeNull();
      expect(["osrm", "estimate"]).toContain(participant.eta.source);
      expect(participant.role).not.toBe("resident");
    }
    const managerView = await call(locationGET, id, managerCookie, {}, "GET");
    expect(managerView.json.participants).toHaveLength(2);

    // An unrelated prospect is refused.
    const stranger = await call(locationGET, id, prospect2Cookie, {}, "GET");
    expect(stranger.status).toBe(403);

    // /api/map: broker and prospect get their own showing only;
    // resident and signed-out get no tracking data.
    async function mapAs(cookie: string | null) {
      const headers: Record<string, string> = cookie ? { cookie } : {};
      const res = await mapGET(new NextRequest("http://localhost/api/map", { headers }));
      return { status: res.status, json: await res.json() };
    }
    const brokerMap = await mapAs(brokerCookie);
    expect(brokerMap.status).toBe(200);
    expect(brokerMap.json.participants).toHaveLength(2);
    expect(brokerMap.json.properties).toHaveLength(1);
    expect(brokerMap.json.properties[0].name).toBe("The Alder");

    const residentMap = await mapAs(residentCookie);
    expect(residentMap.status).toBe(200);
    expect(residentMap.json.participants).toEqual([]);
    for (const property of residentMap.json.properties) {
      expect(property.address).toBe("");
      for (const unit of property.units) {
        expect(unit.activeShowing?.prospectName ?? null).toBeNull();
        expect(unit.activeShowing?.brokerName ?? null).toBeNull();
      }
    }
    const publicMap = await mapAs(null);
    expect(publicMap.json.participants).toEqual([]);

    // Stale honesty: age the broker position past 120 seconds.
    const brokerRow = store.locationShares
      .byShowing(id)
      .find((s) => s.role === "broker")!;
    brokerRow.updatedAt = new Date(Date.now() - 180_000).toISOString();
    const staleView = await call(locationGET, id, prospectCookie, {}, "GET");
    const staleBroker = staleView.json.participants.find((p: any) => p.role === "broker");
    expect(staleBroker.stale).toBe(true);
    expect(staleBroker.ageSeconds).toBeGreaterThanOrEqual(180);
    expect(staleBroker.eta).toBeNull();

    // Revoking deletes the stored position and ends both-sides visibility.
    const revoked = await call(locationDELETE, id, prospectCookie, {}, "DELETE");
    expect(revoked.status).toBe(200);
    expect(store.locationShares.byShowing(id).some((s) => s.role === "prospect")).toBe(false);
    const afterRevoke = await call(locationGET, id, brokerCookie, {}, "GET");
    expect(afterRevoke.json.participants.map((p: any) => p.role)).toEqual(["broker"]);

    // Completing the showing closes the window.
    await call(checkInPOST as Handler, id, brokerCookie, {});
    await call(completePOST as Handler, id, brokerCookie, {});
    const closed = await call(locationGET, id, brokerCookie, {}, "GET");
    expect(closed.json.windowOpen).toBe(false);
    expect(closed.json.participants).toEqual([]);
    const lateShare = await call(locationPOST, id, brokerCookie, { consent: true });
    expect(lateShare.status).toBe(409);
  });

  it("resident surfaces carry no location code", () => {
    const root = join(process.cwd(), "..", "..");
    const residentFiles = [
      "apps/web/app/m/resident/page.tsx",
      "apps/mobile/src/screens/ResidentTabs.tsx",
      "apps/mobile/src/screens/ResidentHome.tsx",
    ];
    for (const file of residentFiles) {
      const source = readFileSync(join(root, file), "utf8");
      expect(source, file).not.toMatch(/geolocation|expo-location|ShowingLocation|watchPosition/);
    }
    const schema = readFileSync(join(root, "packages/db/src/schema.sql"), "utf8");
    expect(schema).toContain("CHECK (role IN ('broker', 'prospect'))");
  });
});
