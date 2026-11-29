import { z } from "zod";

// The task-to-model routing table (D-20261129-ai-routing-table). Feature code
// names a task, never a model or a provider SDK. How to write a task's prompt
// and pick its settings: docs/ai-prompts.md.

type ProviderName = "anthropic"; // Add others here and in providers.ts.

const AI_EFFORTS = ["low", "medium", "high", "xhigh", "max"] as const;
export type AiEffort = (typeof AI_EFFORTS)[number];

/**
 * Each Claude model's usual effort: its API default, sent explicitly
 * (Sonnet 5.5 defaults to high, Haiku 5.5 and Opus 5.5 to medium). A model
 * missing here is a test failure, not a silent default.
 */
export const MODEL_EFFORT: Record<string, AiEffort> = {
	"claude-haiku-5-5": "medium",
	"claude-sonnet-5-5": "high",
	"claude-opus-5-5": "medium",
};

export type ModelRoute = {
	provider: ProviderName;
	model: string;
	/** Thinking counts toward it: leave room beyond the reply itself. */
	maxOutputTokens?: number;
	/**
	 * Not for Claude routes: with thinking on the API takes no temperature.
	 * Steer with `effort` instead; a test keeps temperature off them.
	 */
	temperature?: number;
	/** Left out, resolveRoute sends the model's usual one (MODEL_EFFORT). */
	effort?: AiEffort;
	/** Deadline of one call. */
	timeoutMs?: number;
};

const HAIKU: ModelRoute = {
	provider: "anthropic",
	model: "claude-haiku-5-5",
	maxOutputTokens: 2048,
};
const SONNET: ModelRoute = {
	provider: "anthropic",
	model: "claude-sonnet-5-5",
	maxOutputTokens: 8192,
};

/** Every AI task the app runs, with its default route. */
export const DEFAULT_ROUTES = {
	// The example task (src/server/core/summarize.ts): a short summary of the
	// caller's own text. High volume and simple, so low effort.
	"text.summarize": { ...HAIKU, effort: "low", maxOutputTokens: 1024 },
	// Reserve a drafting task on Sonnet as the pattern for longer replies.
	"text.draft": SONNET,
} as const satisfies Record<string, ModelRoute>;

export type AiTask = keyof typeof DEFAULT_ROUTES;

const routeOverrideSchema = z.object({
	provider: z.enum(["anthropic"]).optional(),
	model: z.string().min(1).optional(),
	maxOutputTokens: z.number().int().positive().optional(),
	temperature: z.number().min(0).max(2).optional(),
	effort: z.enum(AI_EFFORTS).optional(),
	timeoutMs: z.number().int().positive().optional(),
});

type RouteOverrides = Partial<
	Record<AiTask, z.infer<typeof routeOverrideSchema>>
>;

/**
 * AI_ROUTES is a JSON object of partial overrides keyed by task, e.g.
 * {"text.draft":{"model":"claude-opus-5-5"}}. Invalid JSON or unknown tasks
 * throw, so a typo fails loudly instead of silently using defaults.
 */
export function parseRouteOverrides(raw: string | undefined): RouteOverrides {
	if (!raw?.trim()) return {};
	let json: unknown;
	try {
		json = JSON.parse(raw);
	} catch {
		throw new Error("AI_ROUTES is not valid JSON");
	}
	const parsed = z.record(z.string(), routeOverrideSchema).parse(json);
	for (const key of Object.keys(parsed))
		if (!(key in DEFAULT_ROUTES))
			throw new Error(`AI_ROUTES has unknown task "${key}"`);
	return parsed as RouteOverrides;
}

export function resolveRoute(
	task: AiTask,
	env: { AI_ROUTES?: string } = {},
): ModelRoute {
	const override = parseRouteOverrides(env.AI_ROUTES)[task];
	const base: ModelRoute = DEFAULT_ROUTES[task];
	const route: ModelRoute = { ...base, ...override };
	// A route's own effort holds for the model it was chosen for; a model
	// switched by AI_ROUTES without an effort gets that model's usual one.
	const own =
		override?.effort ??
		(override?.model && override.model !== base.model
			? undefined
			: base.effort);
	const effort = own ?? MODEL_EFFORT[route.model];
	return effort ? { ...route, effort } : route;
}
