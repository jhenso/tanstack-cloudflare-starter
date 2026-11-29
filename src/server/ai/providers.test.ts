import { describe, expect, it } from "vitest";
import { gatewayHeaders, gatewayURL, routeProviderOptions } from "./providers";

describe("AI Gateway", () => {
	it("adds /v1 to a gateway URL ending in /anthropic", () => {
		expect(
			gatewayURL({ AI_GATEWAY_URL: "https://gw.example/v1/a/g/anthropic/" }),
		).toBe("https://gw.example/v1/a/g/anthropic/v1");
		expect(gatewayURL({})).toBeUndefined();
	});

	it("never asks the gateway to keep prompt or reply bodies", () => {
		expect(gatewayHeaders({}, "text.summarize")).toMatchObject({
			"cf-aig-collect-log-payload": "false",
		});
	});

	it("sends the route's effort to Anthropic", () => {
		expect(
			routeProviderOptions({
				provider: "anthropic",
				model: "claude-haiku-5-5",
				effort: "low",
			}),
		).toEqual({ anthropic: { effort: "low" } });
	});
});
