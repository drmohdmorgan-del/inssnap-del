/** Browser passkey helper — IEC Credentials Standard (2026-12-13). */
const b64uToBuf = (s: string) => {
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + pad);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0)).buffer;
};
const bufToB64u = (b: ArrayBuffer) => {
  let bin = "";
  for (const byte of new Uint8Array(b)) bin += String.fromCharCode(byte);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

export function passkeySupported(): boolean {
  return typeof window !== "undefined" && "PublicKeyCredential" in window;
}

async function post(body: unknown) {
  const res = await fetch("/api/auth/passkey", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Passkey request failed.");
  return data;
}

/** Registers a passkey for the signed-in user (Face/fingerprint/PIN). */
export async function registerPasskey(): Promise<void> {
  const opts = await post({ action: "register-options" });
  const cred = (await navigator.credentials.create({
    publicKey: {
      ...opts,
      challenge: b64uToBuf(opts.challenge),
      user: { ...opts.user, id: b64uToBuf(opts.user.id) },
      excludeCredentials: (opts.excludeCredentials ?? []).map((c: any) => ({ ...c, id: b64uToBuf(c.id) })),
    },
  })) as PublicKeyCredential | null;
  if (!cred) throw new Error("Passkey creation was cancelled.");
  const r = cred.response as AuthenticatorAttestationResponse;
  await post({
    action: "register-verify", challenge: opts.challenge,
    credential: {
      id: cred.id, type: cred.type,
      response: {
        attestationObject: bufToB64u(r.attestationObject),
        clientDataJSON: bufToB64u(r.clientDataJSON),
        getTransports: typeof r.getTransports === "function" ? r.getTransports() : undefined,
      },
    },
  });
}

/** Signs in with a passkey. Password sign-in remains the fallback. */
export async function loginWithPasskey(email?: string): Promise<void> {
  const opts = await post({ action: "login-options", email: email || undefined });
  const cred = (await navigator.credentials.get({
    publicKey: {
      ...opts,
      challenge: b64uToBuf(opts.challenge),
      allowCredentials: (opts.allowCredentials ?? []).map((c: any) => ({ ...c, id: b64uToBuf(c.id) })),
    },
  })) as PublicKeyCredential | null;
  if (!cred) throw new Error("Passkey sign-in was cancelled.");
  const r = cred.response as AuthenticatorAssertionResponse;
  await post({
    action: "login-verify", challenge: opts.challenge,
    credential: {
      id: cred.id, type: cred.type,
      response: {
        authenticatorData: bufToB64u(r.authenticatorData),
        clientDataJSON: bufToB64u(r.clientDataJSON),
        signature: bufToB64u(r.signature),
      },
    },
  });
}
