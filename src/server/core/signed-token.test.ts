import { beforeAll, describe, expect, it } from "vitest";
import { signToken, verifyToken } from "./signed-token";

beforeAll(() => {
	process.env.BETTER_AUTH_SECRET = "test-secret-for-signed-tokens";
});

describe("signed tokens", () => {
	it("verifies a token under the domain it was signed for", async () => {
		const token = await signToken("invite-v1:", { org: "o1", exp: 123 });
		expect(await verifyToken("invite-v1:", token)).toEqual({
			org: "o1",
			exp: 123,
		});
	});

	it("refuses another domain, a changed payload and junk", async () => {
		const token = await signToken("invite-v1:", { org: "o1" });
		expect(await verifyToken("reset-v1:", token)).toBeNull();
		const [, sig] = token.split(".");
		const forged = `${btoa(JSON.stringify({ org: "o2" })).replace(/=+$/, "")}.${sig}`;
		expect(await verifyToken("invite-v1:", forged)).toBeNull();
		expect(await verifyToken("invite-v1:", "nope")).toBeNull();
		expect(await verifyToken("invite-v1:", `${token}.x`)).toBeNull();
	});
});
