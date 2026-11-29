import { env } from "cloudflare:workers";

/**
 * Signed tokens for links and people without an account (invites, guests):
 * base64url(JSON payload) + "." + base64url(HMAC-SHA256), signed
 * with BETTER_AUTH_SECRET. The MAC covers a domain prefix (e.g.
 * "invite-v1:"), so a token signed for one purpose never verifies for
 * another. Each token module keeps its own payload type, TTLs and field
 * checks; this file only signs and checks the MAC.
 */

const enc = new TextEncoder();

function secret(): string {
	const s =
		(env as unknown as Record<string, string | undefined>).BETTER_AUTH_SECRET ??
		process.env.BETTER_AUTH_SECRET;
	if (!s) throw new Error("BETTER_AUTH_SECRET is not set");
	return s;
}

function b64url(bytes: Uint8Array): string {
	let s = "";
	for (const b of bytes) s += String.fromCharCode(b);
	return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(s: string): Uint8Array {
	const b = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
	return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

function hmacKey(usage: "sign" | "verify") {
	return crypto.subtle.importKey(
		"raw",
		enc.encode(secret()),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		[usage],
	);
}

/** Signs `payload` (serialized as given) under `domain`. */
export async function signToken(
	domain: string,
	payload: object,
): Promise<string> {
	const body = b64url(enc.encode(JSON.stringify(payload)));
	const sig = await crypto.subtle.sign(
		"HMAC",
		await hmacKey("sign"),
		enc.encode(domain + body),
	);
	return `${body}.${b64url(new Uint8Array(sig))}`;
}

/**
 * The decoded payload object when the token is well formed and its MAC
 * matches `domain`, else null. The caller checks the fields and expiry.
 */
export async function verifyToken(
	domain: string,
	token: string,
): Promise<Record<string, unknown> | null> {
	try {
		const [body, sig, extra] = token.split(".");
		if (!body || !sig || extra !== undefined) return null;
		// subtle.verify compares the MAC in constant time.
		const ok = await crypto.subtle.verify(
			"HMAC",
			await hmacKey("verify"),
			fromB64url(sig) as BufferSource,
			enc.encode(domain + body),
		);
		if (!ok) return null;
		const p: unknown = JSON.parse(new TextDecoder().decode(fromB64url(body)));
		return typeof p === "object" && p !== null
			? (p as Record<string, unknown>)
			: null;
	} catch {
		return null;
	}
}
