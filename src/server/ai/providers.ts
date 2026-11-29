import { createAnthropic } from "@ai-sdk/anthropic";
import type { LanguageModel } from "ai";
import type { ModelRoute } from "./tasks";

export type ProviderEnv = {
	ANTHROPIC_API_KEY?: string;
	/**
	 * Optional Cloudflare AI Gateway base URL for Anthropic, e.g.
	 * https://gateway.ai.cloudflare.com/v1/<acct>/<gateway>/anthropic
	 * (gets /v1 added). Empty: calls go to Anthropic direct.
	 */
	AI_GATEWAY_URL?: string;
	/** Token of an authenticated gateway (cf-aig-authorization). */
	AI_GATEWAY_TOKEN?: string;
};

/**
 * Headers for a call through AI Gateway. The gateway keeps request metadata
 * but never prompt or reply bodies (they can hold user text); the task name
 * rides along so calls can be read per task.
 */
export function gatewayHeaders(
	env: ProviderEnv,
	task?: string,
): Record<string, string> {
	return {
		"cf-aig-collect-log-payload": "false",
		...(task ? { "cf-aig-metadata": JSON.stringify({ task }) } : {}),
		...(env.AI_GATEWAY_TOKEN
			? { "cf-aig-authorization": `Bearer ${env.AI_GATEWAY_TOKEN}` }
			: {}),
	};
}

/** The gateway base URL, or undefined to go to the provider direct. */
export function gatewayURL(env: ProviderEnv): string | undefined {
	const raw = env.AI_GATEWAY_URL?.trim().replace(/\/+$/, "");
	if (!raw) return undefined;
	return raw.endsWith("/anthropic") ? `${raw}/v1` : raw;
}

export function getModel(
	route: ModelRoute,
	env: ProviderEnv,
	task?: string,
): LanguageModel {
	switch (route.provider) {
		case "anthropic": {
			const baseURL = gatewayURL(env);
			return createAnthropic({
				apiKey: env.ANTHROPIC_API_KEY,
				...(baseURL ? { baseURL, headers: gatewayHeaders(env, task) } : {}),
			})(route.model);
		}
		default: {
			const never: never = route.provider;
			throw new Error(`Unknown AI provider: ${String(never)}`);
		}
	}
}

/** Call-level provider options: the route's effort (Anthropic only). */
export function routeProviderOptions(route: ModelRoute) {
	if (route.provider !== "anthropic" || !route.effort) return undefined;
	return { anthropic: { effort: route.effort } };
}
