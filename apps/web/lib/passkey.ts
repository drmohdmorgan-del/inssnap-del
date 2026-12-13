/**
 * Passkey (WebAuthn) MFA — IEC Credentials Standard (DrMorgan, 2026-12-13):
 * passkey registration + login with password fallback, $0 (node:crypto
 * only, no new dependency). Attestation "none" is requested, so fmt=none
 * is accepted; assertion signatures are verified for ES256 (-7) and
 * RS256 (-257). Challenges are single-use, 5-minute TTL. Credentials
 * persist in Postgres when DATABASE_URL is set (table created lazily,
 * CREATE TABLE IF NOT EXISTS — same DDL as packages/db schema.sql),
 * otherwise in process memory alongside the in-memory seed store.
 */
import { createHash, createPublicKey, randomBytes, timingSafeEqual, verify as cryptoVerify } from "node:crypto";

export interface PasskeyCredential {
  id: string; // base64url credential id
  userId: string;
  organizationId: string;
  publicKeyJwk: Record<string, unknown>;
  alg: number;
  signCount: number;
  transports?: string[];
}

const b64u = (b: Buffer | Uint8Array) => Buffer.from(b).toString("base64url");
export const b64uDecode = (s: string) => Buffer.from(s, "base64url");

// ---- Minimal CBOR decoder (maps, arrays, byte/text strings, ints) ----
export function cborDecode(buf: Buffer, offset = 0): { value: unknown; next: number } {
  const first = buf[offset];
  const major = first >> 5;
  let ai = first & 0x1f;
  let pos = offset + 1;
  let arg: number;
  if (ai < 24) arg = ai;
  else if (ai === 24) { arg = buf[pos]; pos += 1; }
  else if (ai === 25) { arg = buf.readUInt16BE(pos); pos += 2; }
  else if (ai === 26) { arg = buf.readUInt32BE(pos); pos += 4; }
  else if (ai === 27) { arg = Number(buf.readBigUInt64BE(pos)); pos += 8; }
  else throw new Error("unsupported CBOR additional info");
  switch (major) {
    case 0: return { value: arg, next: pos };
    case 1: return { value: -1 - arg, next: pos };
    case 2: return { value: buf.subarray(pos, pos + arg), next: pos + arg };
    case 3: return { value: buf.subarray(pos, pos + arg).toString("utf8"), next: pos + arg };
    case 4: {
      const arr: unknown[] = [];
      for (let i = 0; i < arg; i++) { const r = cborDecode(buf, pos); arr.push(r.value); pos = r.next; }
      return { value: arr, next: pos };
    }
    case 5: {
      const map = new Map<unknown, unknown>();
      for (let i = 0; i < arg; i++) {
        const k = cborDecode(buf, pos); pos = k.next;
        const v = cborDecode(buf, pos); pos = v.next;
        map.set(k.value, v.value);
      }
      return { value: map, next: pos };
    }
    case 7:
      if (ai === 20) return { value: false, next: pos };
      if (ai === 21) return { value: true, next: pos };
      if (ai === 22) return { value: null, next: pos };
      throw new Error("unsupported CBOR simple value");
    default: throw new Error("unsupported CBOR major type");
  }
}

function coseToJwk(cose: Map<unknown, unknown>): { jwk: Record<string, unknown>; alg: number } {
  const kty = cose.get(1) as number;
  const alg = cose.get(3) as number;
  if (kty === 2 && alg === -7) {
    const x = cose.get(-2) as Buffer, y = cose.get(-3) as Buffer;
    if (!x || !y) throw new Error("bad EC2 key");
    return { alg, jwk: { kty: "EC", crv: "P-256", x: b64u(x), y: b64u(y) } };
  }
  if (kty === 3 && alg === -257) {
    const n = cose.get(-1) as Buffer, e = cose.get(-2) as Buffer;
    if (!n || !e) throw new Error("bad RSA key");
    return { alg, jwk: { kty: "RSA", n: b64u(n), e: b64u(e) } };
  }
  throw new Error(`unsupported COSE key kty=${kty} alg=${alg}`);
}

interface ClientData { type: string; challenge: string; origin: string }
function parseClientData(raw: Buffer, expectType: string, challenge: string, origin: string): void {
  const cd = JSON.parse(raw.toString("utf8")) as ClientData;
  if (cd.type !== expectType) throw new Error("clientData type mismatch");
  const a = Buffer.from(cd.challenge), b = Buffer.from(challenge);
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw new Error("challenge mismatch");
  if (cd.origin !== origin) throw new Error("origin mismatch");
}

function checkAuthData(authData: Buffer, rpId: string): { flags: number; signCount: number } {
  if (authData.length < 37) throw new Error("authData too short");
  const rpHash = createHash("sha256").update(rpId).digest();
  if (!timingSafeEqual(authData.subarray(0, 32), rpHash)) throw new Error("rpId hash mismatch");
  const flags = authData[32];
  if (!(flags & 0x01)) throw new Error("user presence required");
  if (!(flags & 0x04)) throw new Error("user verification required");
  return { flags, signCount: authData.readUInt32BE(33) };
}

/** Verifies a registration attestation (fmt=none). Returns the credential to store. */
export function verifyRegistration(input: {
  attestationObject: Buffer; clientDataJSON: Buffer;
  challenge: string; origin: string; rpId: string;
  userId: string; organizationId: string; transports?: string[];
}): PasskeyCredential {
  parseClientData(input.clientDataJSON, "webauthn.create", input.challenge, input.origin);
  const att = cborDecode(input.attestationObject).value as Map<unknown, unknown>;
  if (att.get("fmt") !== "none") throw new Error("only attestation fmt=none is accepted");
  const authData = att.get("authData") as Buffer;
  const { flags, signCount } = checkAuthData(authData, input.rpId);
  if (!(flags & 0x40)) throw new Error("attested credential data missing");
  let pos = 37 + 16; // rpIdHash+flags+count + AAGUID
  const credIdLen = authData.readUInt16BE(pos); pos += 2;
  const credId = authData.subarray(pos, pos + credIdLen); pos += credIdLen;
  const cose = cborDecode(authData, pos).value as Map<unknown, unknown>;
  const { jwk, alg } = coseToJwk(cose);
  createPublicKey({ key: jwk as never, format: "jwk" }); // validate
  return {
    id: b64u(credId), userId: input.userId, organizationId: input.organizationId,
    publicKeyJwk: jwk, alg, signCount, transports: input.transports,
  };
}

/** Verifies a login assertion against a stored credential. Returns new signCount. */
export function verifyAssertion(input: {
  credential: PasskeyCredential; authenticatorData: Buffer; clientDataJSON: Buffer;
  signature: Buffer; challenge: string; origin: string; rpId: string;
}): number {
  parseClientData(input.clientDataJSON, "webauthn.get", input.challenge, input.origin);
  const { signCount } = checkAuthData(input.authenticatorData, input.rpId);
  if (signCount !== 0 && input.credential.signCount !== 0 && signCount <= input.credential.signCount) {
    throw new Error("sign count did not increase (possible cloned authenticator)");
  }
  const signed = Buffer.concat([
    input.authenticatorData,
    createHash("sha256").update(input.clientDataJSON).digest(),
  ]);
  const key = createPublicKey({ key: input.credential.publicKeyJwk as never, format: "jwk" });
  const ok = input.credential.alg === -7
    ? cryptoVerify("sha256", signed, { key, dsaEncoding: "der" }, input.signature)
    : cryptoVerify("sha256", signed, key, input.signature);
  if (!ok) throw new Error("signature verification failed");
  return signCount;
}

// ---- Challenge + credential stores ----
interface Challenge { challenge: string; userId: string | null; expiresAt: number }
const g = globalThis as typeof globalThis & {
  __inssnappPasskeyChallenges?: Map<string, Challenge>;
  __inssnappPasskeys?: Map<string, PasskeyCredential>;
  __inssnappPasskeyPool?: unknown;
};
const challenges = () => (g.__inssnappPasskeyChallenges ??= new Map());
const memCreds = () => (g.__inssnappPasskeys ??= new Map());

export function issueChallenge(userId: string | null): string {
  const challenge = b64u(randomBytes(32));
  challenges().set(challenge, { challenge, userId, expiresAt: Date.now() + 5 * 60_000 });
  return challenge;
}
/** Single-use: consumes and returns the challenge record, or null. */
export function consumeChallenge(challenge: string): Challenge | null {
  const c = challenges().get(challenge);
  challenges().delete(challenge);
  if (!c || c.expiresAt <= Date.now()) return null;
  return c;
}

async function pool(): Promise<any | null> {
  if (!process.env.DATABASE_URL) return null;
  if (!g.__inssnappPasskeyPool) {
    const { default: pg } = await import("pg");
    const p = new pg.Pool({ connectionString: process.env.DATABASE_URL });
    await p.query(`CREATE TABLE IF NOT EXISTS passkey_credentials (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, organization_id TEXT NOT NULL,
      public_key_jwk JSONB NOT NULL, alg INTEGER NOT NULL,
      sign_count BIGINT NOT NULL DEFAULT 0, transports TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    g.__inssnappPasskeyPool = p;
  }
  return g.__inssnappPasskeyPool;
}

export async function saveCredential(cred: PasskeyCredential): Promise<void> {
  const p = await pool();
  if (!p) { memCreds().set(cred.id, cred); return; }
  await p.query(
    `INSERT INTO passkey_credentials (id, user_id, organization_id, public_key_jwk, alg, sign_count, transports)
     VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO NOTHING`,
    [cred.id, cred.userId, cred.organizationId, JSON.stringify(cred.publicKeyJwk), cred.alg, cred.signCount, (cred.transports ?? []).join(",")],
  );
}
export async function getCredential(id: string): Promise<PasskeyCredential | null> {
  const p = await pool();
  if (!p) return memCreds().get(id) ?? null;
  const r = await p.query(`SELECT * FROM passkey_credentials WHERE id = $1`, [id]);
  const row = r.rows[0];
  if (!row) return null;
  return { id: row.id, userId: row.user_id, organizationId: row.organization_id,
    publicKeyJwk: row.public_key_jwk, alg: row.alg, signCount: Number(row.sign_count),
    transports: row.transports ? String(row.transports).split(",") : [] };
}
export async function listCredentials(userId: string): Promise<PasskeyCredential[]> {
  const p = await pool();
  if (!p) return [...memCreds().values()].filter((c) => c.userId === userId);
  const r = await p.query(`SELECT * FROM passkey_credentials WHERE user_id = $1`, [userId]);
  return Promise.all(r.rows.map((row: any) => getCredential(row.id))).then((x) => x.filter(Boolean) as PasskeyCredential[]);
}
export async function updateSignCount(id: string, signCount: number): Promise<void> {
  const p = await pool();
  if (!p) { const c = memCreds().get(id); if (c) c.signCount = signCount; return; }
  await p.query(`UPDATE passkey_credentials SET sign_count = $2 WHERE id = $1`, [id, signCount]);
}
