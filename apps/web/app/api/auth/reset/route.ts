/**
 * Reset password with the emailed code — IEC Credentials Standard
 * (2026-12-13). POST { email, code, newPassword }. On success the
 * password hash is replaced and every existing session is revoked.
 */
import { NextRequest, NextResponse } from "next/server";
import { hashPassword } from "@inssnapp/auth";
import { getAuthStore } from "../../../../lib/auth-store";
import { db } from "../../../../lib/db";
import { checkRateLimit, clientIp, rateLimitExceeded, rateLimitPresets } from "../../../../lib/rate-limit";

export async function POST(req: NextRequest) {
  const limits = rateLimitPresets();
  const ipCheck = checkRateLimit(`reset:ip:${clientIp(req)}`, limits.mfaPerIp);
  if (!ipCheck.allowed) return rateLimitExceeded(ipCheck.retryAfterSeconds);
  const body = (await req.json().catch(() => ({}))) as {
    email?: unknown; code?: unknown; newPassword?: unknown;
  };
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const code = typeof body.code === "string" ? body.code.trim() : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
  if (!email || !code) {
    return NextResponse.json({ error: "Email and reset code are required." }, { status: 400 });
  }
  if (newPassword.length < 8 || newPassword.length > 128) {
    return NextResponse.json({ error: "Password must be 8–128 characters." }, { status: 400 });
  }
  const store = getAuthStore();
  const user = await store.getUserByEmailAnyOrg(email);
  if (!user) return NextResponse.json({ error: "That reset code is invalid or expired." }, { status: 401 });
  const consumed = await db.verificationCodes.consume(user.organizationId, email, code, "password_reset");
  if (!consumed.ok) {
    return NextResponse.json({ error: "That reset code is invalid or expired." }, { status: 401 });
  }
  await store.setPasswordHash(user.id, await hashPassword(newPassword));
  await store.revokeUserSessions(user.id);
  return NextResponse.json({ ok: true, message: "Password updated. Sign in with your new password." });
}
