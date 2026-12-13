/**
 * Passkey (WebAuthn) registration + login — IEC Credentials Standard
 * (2026-12-13). Password sign-in remains the fallback at /api/auth/login.
 * POST { action }:
 *   register-options  (session required; 401 unauthenticated)
 *   register-verify   (session required) { challenge, credential }
 *   login-options     { email? } → challenge + allowCredentials
 *   login-verify      { challenge, credential } → session cookie
 * Passkey login requires user verification (Face/fingerprint/PIN), so it
 * satisfies the MFA step for MFA-enrolled accounts.
 */
import { NextRequest, NextResponse } from "next/server";
import { getAuthStore } from "../../../../lib/auth-store";
import { getSessionUser, issueSessionResponse, unauthorized } from "../../../../lib/auth-helpers";
import {
  b64uDecode, consumeChallenge, getCredential, issueChallenge, listCredentials,
  saveCredential, updateSignCount, verifyAssertion, verifyRegistration,
} from "../../../../lib/passkey";
import { checkRateLimit, clientIp, rateLimitExceeded, rateLimitPresets } from "../../../../lib/rate-limit";

function rp(req: NextRequest): { rpId: string; origin: string } {
  const url = new URL(req.url);
  const origin = req.headers.get("origin") || url.origin;
  return { rpId: new URL(origin).hostname, origin };
}

export async function POST(req: NextRequest) {
  const limits = rateLimitPresets();
  const ipCheck = checkRateLimit(`passkey:ip:${clientIp(req)}`, limits.loginPerIp);
  if (!ipCheck.allowed) return rateLimitExceeded(ipCheck.retryAfterSeconds);
  const body = (await req.json().catch(() => ({}))) as Record<string, any>;
  const { rpId, origin } = rp(req);
  const store = getAuthStore();

  if (body.action === "register-options") {
    const user = await getSessionUser(req);
    if (!user) return unauthorized();
    const existing = await listCredentials(user.userId);
    return NextResponse.json({
      challenge: issueChallenge(user.userId),
      rp: { id: rpId, name: "INSSNAPP" },
      user: { id: Buffer.from(user.userId).toString("base64url"), name: user.email, displayName: user.fullName },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
      excludeCredentials: existing.map((c) => ({ type: "public-key", id: c.id, transports: c.transports })),
      authenticatorSelection: { residentKey: "preferred", userVerification: "required" },
      attestation: "none",
      timeout: 300000,
    });
  }

  if (body.action === "register-verify") {
    const user = await getSessionUser(req);
    if (!user) return unauthorized();
    const ch = typeof body.challenge === "string" ? consumeChallenge(body.challenge) : null;
    if (!ch || ch.userId !== user.userId) {
      return NextResponse.json({ error: "Passkey challenge expired. Try again." }, { status: 401 });
    }
    try {
      const cred = verifyRegistration({
        attestationObject: b64uDecode(body.credential.response.attestationObject),
        clientDataJSON: b64uDecode(body.credential.response.clientDataJSON),
        challenge: ch.challenge, origin, rpId,
        userId: user.userId, organizationId: user.organizationId,
        transports: body.credential.response.getTransports ?? body.credential.transports,
      });
      await saveCredential(cred);
      return NextResponse.json({ ok: true, credentialId: cred.id });
    } catch (e) {
      return NextResponse.json({ error: `Passkey registration failed: ${(e as Error).message}` }, { status: 401 });
    }
  }

  if (body.action === "login-options") {
    let allowCredentials: unknown[] = [];
    if (typeof body.email === "string" && body.email.trim()) {
      const user = await store.getUserByEmailAnyOrg(body.email.trim().toLowerCase());
      if (user) {
        allowCredentials = (await listCredentials(user.id)).map((c) => ({
          type: "public-key", id: c.id, transports: c.transports,
        }));
      }
    }
    return NextResponse.json({
      challenge: issueChallenge(null), rpId, allowCredentials,
      userVerification: "required", timeout: 300000,
    });
  }

  if (body.action === "login-verify") {
    const ch = typeof body.challenge === "string" ? consumeChallenge(body.challenge) : null;
    if (!ch) return NextResponse.json({ error: "Passkey challenge expired. Try again." }, { status: 401 });
    const credId = body.credential?.id;
    const cred = typeof credId === "string" ? await getCredential(credId) : null;
    if (!cred) return NextResponse.json({ error: "Passkey not recognized." }, { status: 401 });
    try {
      const signCount = verifyAssertion({
        credential: cred,
        authenticatorData: b64uDecode(body.credential.response.authenticatorData),
        clientDataJSON: b64uDecode(body.credential.response.clientDataJSON),
        signature: b64uDecode(body.credential.response.signature),
        challenge: ch.challenge, origin, rpId,
      });
      await updateSignCount(cred.id, signCount);
    } catch (e) {
      return NextResponse.json({ error: `Passkey sign-in failed: ${(e as Error).message}` }, { status: 401 });
    }
    const user = await store.getUserById(cred.userId);
    if (!user || !user.emailVerified) return unauthorized();
    return issueSessionResponse(user);
  }

  return NextResponse.json({ error: "Unknown passkey action." }, { status: 400 });
}
