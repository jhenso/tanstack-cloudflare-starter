import { generateText, Output } from "ai";
import type { z } from "zod";
import { AppError } from "#/lib/app-error";
import { m } from "#/paraglide/messages.js";
import { errorName, logEvent } from "#/server/observability";
import { getModel, type ProviderEnv, routeProviderOptions } from "./providers";
import { type AiTask, resolveRoute } from "./tasks";

type AiEnv = ProviderEnv & { AI_ROUTES?: string };

/** The Worker's env and secrets (process.env under nodejs_compat). */
function processEnv(): AiEnv {
	return process.env as AiEnv;
}

export type GenerateOptions<S extends z.ZodType> = {
	task: AiTask;
	/** The rules: who it is for and why (docs/ai-prompts.md). */
	system: string;
	/** This call's inputs, untrusted text fenced in a named tag. */
	prompt: string;
	schema: S;
	env?: AiEnv;
	abortSignal?: AbortSignal;
};

/**
 * One structured reply for a task. The route comes from the routing table;
 * the log line has the task, model, token counts and time, never the prompt
 * or the reply.
 */
export async function generateForTask<S extends z.ZodType>(
	opts: GenerateOptions<S>,
): Promise<z.infer<S>> {
	const env = opts.env ?? processEnv();
	if (!env.ANTHROPIC_API_KEY) throw new AppError(m.ai_error_not_set_up(), 503);
	const route = resolveRoute(opts.task, env);
	const started = Date.now();
	try {
		const result = await generateText({
			model: getModel(route, env, opts.task),
			system: opts.system,
			prompt: opts.prompt,
			output: Output.object({ schema: opts.schema }),
			maxOutputTokens: route.maxOutputTokens,
			temperature: route.temperature,
			providerOptions: routeProviderOptions(route),
			abortSignal: route.timeoutMs
				? AbortSignal.any([
						AbortSignal.timeout(route.timeoutMs),
						...(opts.abortSignal ? [opts.abortSignal] : []),
					])
				: opts.abortSignal,
		});
		logEvent("ai.call", {
			task: opts.task,
			model: route.model,
			effort: route.effort,
			input_tokens: result.usage.inputTokens,
			output_tokens: result.usage.outputTokens,
			finish: result.finishReason,
			ms: Date.now() - started,
		});
		return result.output as z.infer<S>;
	} catch (err) {
		logEvent(
			"ai.failed",
			{ task: opts.task, model: route.model, error: errorName(err) },
			"error",
			err,
		);
		throw new AppError(m.ai_error_failed(), 503);
	}
}

/** User- or web-supplied text inside a named tag, closing tag stripped. */
export function fence(tag: string, text: string): string {
	const clean = text.replaceAll(`</${tag}>`, "");
	return `<${tag}>\n${clean}\n</${tag}>`;
}
