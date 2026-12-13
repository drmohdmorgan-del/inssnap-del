/**
 * Forgot password — IEC Credentials Standard (2026-12-13).
 * POST { email } → always the same generic 200 (no account oracle).
 * When the account exists, a 6-digit reset code (15-min TTL, purpose
 * "password_reset") is emailed through the existing notification path.
 * Complete the reset at POST /api/auth/reset.
 */
import { NextRequest, NextResponse } from "next/server";
import { getAuthStore } from "../../../../lib/auth-store";
import { db } from "../../../../lib/db";
import { notifyPasswordResetCode } from "../../../../lib/notifications";
import { checkRateLimit, clientIp, rateLimitExceeded, rateLimitPresets } from "../../../../lib/rate-limit";

export async function POST(req: NextRequest) {
  const limits = rateLimitPresets();
  const ipCheck = checkRateLimit(`forgot:ip:${clientIp(req)}`, limits.signupPerIp);
  if (!ipCheck.allowed) return rateLimitExceeded(ipCheck.retryAfterSeconds);
  const body = (await req.json().catch(() => ({}))) as { email?: unknown };
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const generic = NextResponse.json({
    ok: true,
    message: "If an account exists for that email, a password reset code has been sent.",
  });
  if (!email) return generic;
  const acctCheck = checkRateLimit(`forgot:acct:${email}`, limits.mfaPerIp);
  if (!acctCheck.allowed) return rateLimitExceeded(acctCheck.retryAfterSeconds);
  const user = await getAuthStore().getUserByEmailAnyOrg(email);
  if (!user) return generic;
  const vc = await db.verificationCodes.issue(user.organizationId, email, "password_reset");
  await notifyPasswordResetCode(user.organizationId, email, vc.code);
  return generic;
}
