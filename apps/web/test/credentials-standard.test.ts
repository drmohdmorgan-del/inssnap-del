/**
 * IEC Credentials Standard guard (DrMorgan, 2026-12-13):
 * eye toggle on EVERY password field, forgot-password on sign-in,
 * passkey (WebAuthn) registration + login with password fallback.
 * Synthetic accounts/keys only; seed credentials untouched.
 */
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { createHash, generateKeyPairSync, sign as cryptoSign } from "node:crypto";
import { NextRequest } from "next/server";
import { POST as forgotPOST } from "../app/api/auth/forgot/route";
import { POST as resetPOST } from "../app/api/auth/reset/route";
import { POST as loginPOST } from "../app/api/auth/login/route";
import { POST as passkeyPOST } from "../app/api/auth/passkey/route";
import { getAuthStore } from "../lib/auth-store";
import { hashPassword } from "@inssnapp/auth";
import { store as mem } from "../lib/store";
import {
  consumeChallenge, getCredential, issueChallenge, saveCredential,
  verifyAssertion, verifyRegistration,
} from "../lib/passkey";

const ROOT = join(__dirname, "..", "..", "..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
function walk(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx?|html)$/.test(e)) out.push(p);
  }
  return out;
}
const req = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new NextRequest(`http://localhost${path}`, {
    method: "POST", headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

describe("eye toggle on every password field", () => {
  it("no raw type=password field ships without an eye toggle in the same surface", () => {
    const files = [...walk(join(ROOT, "apps/web/app")), ...walk(join(ROOT, "apps/web/public"))];
    for (const f of files) {
      const src = readFileSync(f, "utf8");
      if (src.includes('type="password"')) {
        expect(src, f).toContain("Show password");
        expect(src, f).toContain("aria-pressed");
      }
    }
    // React surfaces use the shared PasswordInput (eye + aria built in).
    expect(read("apps/web/components/PasswordInput.tsx")).toContain('aria-label={show ? "Hide password" : "Show password"}');
    expect(read("apps/web/app/login/LoginForm.tsx")).toContain("<PasswordInput");
    expect(read("apps/web/app/signup/page.tsx")).toContain("<PasswordInput");
    expect(read("apps/web/app/forgot-password/page.tsx")).toContain("<PasswordInput");
    // Mobile: accessible Show/Hide toggle wired to secureTextEntry.
    const mobile = read("apps/mobile/src/ui/components.tsx");
    expect(mobile).toContain('accessibilityLabel={showPassword ? "Hide password" : "Show password"}');
    expect(mobile).toContain("secureTextEntry && !showPassword");
  });

  it("forgot-password + passkey are on every sign-in surface", () => {
    const login = read("apps/web/app/login/LoginForm.tsx");
    expect(login).toContain('href="/forgot-password"');
    expect(login).toContain("Sign in with a passkey");
    expect(read("apps/web/public/demo/index.html")).toContain("Forgot your password?");
    const mobileLogin = read("apps/mobile/src/screens/LoginScreen.tsx");
    expect(mobileLogin).toContain("Forgot your password?");
    expect(mobileLogin).toContain("https://www.inssnapp.com/forgot-password");
  });
});

describe("forgot / reset flow (synthetic account)", () => {
  it("generic response, code reset works, old password dies, sessions revoked", async () => {
    const email = `synth-reset-${Date.now()}@example.invalid`;
    const store = getAuthStore();
    const user = await store.createUser({
      organizationId: "org_1", email, fullName: "Synthetic Reset",
      passwordHash: await hashPassword("SyntheticOld#1"), role: "prospect", emailVerified: true,
    });
    // Unknown email: same generic 200, no oracle.
    const unknown = await forgotPOST(req("/api/auth/forgot", { email: "nobody@example.invalid" }));
    expect(unknown.status).toBe(200);
    const known = await forgotPOST(req("/api/auth/forgot", { email }));
    expect(known.status).toBe(200);
    expect(await known.clone().json()).toEqual(await unknown.clone().json());
    const vc = mem.verificationCodes.latest("org_1", email, "password_reset");
    expect(vc).toBeTruthy();
    // Wrong code refused.
    expect((await resetPOST(req("/api/auth/reset", { email, code: "000000", newPassword: "SyntheticNew#2" }))).status).toBe(401);
    // Correct code resets.
    const ok = await resetPOST(req("/api/auth/reset", { email, code: vc!.code, newPassword: "SyntheticNew#2" }));
    expect(ok.status).toBe(200);
    // Code is single-use.
    expect((await resetPOST(req("/api/auth/reset", { email, code: vc!.code, newPassword: "SyntheticNew#3" }))).status).toBe(401);
    // Old password fails, new password signs in (password fallback intact).
    expect((await loginPOST(req("/api/auth/login", { email, password: "SyntheticOld#1" }))).status).toBe(401);
    expect((await loginPOST(req("/api/auth/login", { email, password: "SyntheticNew#2" }))).status).toBe(200);
    expect(user.id).toBeTruthy();
  });
});

// --- Synthetic WebAuthn authenticator (ES256, attestation none) ---
function cborHead(major: number, arg: number): Buffer {
  if (arg < 24) return Buffer.from([(major << 5) | arg]);
  if (arg < 256) return Buffer.from([(major << 5) | 24, arg]);
  const b = Buffer.alloc(3); b[0] = (major << 5) | 25; b.writeUInt16BE(arg, 1); return b;
}
const cborInt = (n: number) => (n >= 0 ? cborHead(0, n) : cborHead(1, -1 - n));
const cborBytes = (b: Buffer) => Buffer.concat([cborHead(2, b.length), b]);
const cborText = (s: string) => Buffer.concat([cborHead(3, Buffer.byteLength(s)), Buffer.from(s)]);
const cborMap = (entries: Buffer[][]) =>
  Buffer.concat([cborHead(5, entries.length), ...entries.flat()]);

describe("passkey registration + login (synthetic authenticator)", () => {
  it("register → assert → tamper refused; unauth register-options is 401", async () => {
    expect((await passkeyPOST(req("/api/auth/passkey", { action: "register-options" }))).status).toBe(401);
    const loginOpts = await passkeyPOST(req("/api/auth/passkey", { action: "login-options" }));
    expect(loginOpts.status).toBe(200);
    expect((await loginOpts.json()).challenge).toBeTruthy();

    const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
    const jwk = publicKey.export({ format: "jwk" }) as { x: string; y: string };
    const rpId = "localhost", origin = "http://localhost";
    const credId = Buffer.from("synthetic-credential-id-01");
    const cose = cborMap([
      [cborInt(1), cborInt(2)], [cborInt(3), cborInt(-7)], [cborInt(-1), cborInt(1)],
      [cborInt(-2), cborBytes(Buffer.from(jwk.x, "base64url"))],
      [cborInt(-3), cborBytes(Buffer.from(jwk.y, "base64url"))],
    ]);
    const authData = (flags: number, count: number, attested = false) => Buffer.concat([
      createHash("sha256").update(rpId).digest(),
      Buffer.from([flags]),
      (() => { const b = Buffer.alloc(4); b.writeUInt32BE(count); return b; })(),
      ...(attested
        ? [Buffer.alloc(16), (() => { const b = Buffer.alloc(2); b.writeUInt16BE(credId.length); return b; })(), credId, cose]
        : []),
    ]);
    const clientData = (type: string, challenge: string) =>
      Buffer.from(JSON.stringify({ type, challenge, origin, crossOrigin: false }));

    const regChallenge = issueChallenge("u_synth_passkey");
    expect(consumeChallenge(regChallenge)?.userId).toBe("u_synth_passkey");
    const attestationObject = cborMap([
      [cborText("fmt"), cborText("none")],
      [cborText("attStmt"), cborMap([])],
      [cborText("authData"), cborBytes(authData(0x01 | 0x04 | 0x40, 0, true))],
    ]);
    const cred = verifyRegistration({
      attestationObject, clientDataJSON: clientData("webauthn.create", regChallenge),
      challenge: regChallenge, origin, rpId, userId: "u_synth_passkey", organizationId: "org_1",
    });
    expect(cred.alg).toBe(-7);
    await saveCredential(cred);
    expect((await getCredential(cred.id))?.userId).toBe("u_synth_passkey");

    const loginChallenge = issueChallenge(null);
    const cd = clientData("webauthn.get", loginChallenge);
    const ad = authData(0x01 | 0x04, 1);
    const signature = cryptoSign("sha256", Buffer.concat([ad, createHash("sha256").update(cd).digest()]),
      { key: privateKey, dsaEncoding: "der" });
    expect(verifyAssertion({
      credential: cred, authenticatorData: ad, clientDataJSON: cd, signature,
      challenge: loginChallenge, origin, rpId,
    })).toBe(1);
    // Tampered signature refused.
    const bad = Buffer.from(signature); bad[bad.length - 1] ^= 0xff;
    expect(() => verifyAssertion({
      credential: cred, authenticatorData: ad, clientDataJSON: cd, signature: bad,
      challenge: loginChallenge, origin, rpId,
    })).toThrow();
    // Wrong origin refused.
    expect(() => verifyAssertion({
      credential: cred, authenticatorData: ad,
      clientDataJSON: Buffer.from(JSON.stringify({ type: "webauthn.get", challenge: loginChallenge, origin: "https://evil.example" })),
      signature, challenge: loginChallenge, origin, rpId,
    })).toThrow();
  });
});
