# Writing AI prompts

How this app writes the prompts and route settings behind every AI task. It follows Anthropic's [Prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) and the pages for the models we route to ([Haiku 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-haiku-5-5), [Sonnet 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-5), [Opus 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5)). Read it before you add a task or change a prompt. When a model in `src/server/ai/tasks.ts` changes, reread that model's page and update this file.

The privacy rules in `AGENTS.md` and the structured-output limits (below) come first; nothing here overrides them.

## Where prompts live

- A task's route (provider, model, effort, output cap, deadline) is in `DEFAULT_ROUTES` in `src/server/ai/tasks.ts`; an environment can move a task with `AI_ROUTES` in `wrangler.jsonc` or a secret. Feature code names a task, never a model (D-20261129-ai-routing-table).
- A task's system prompt is a constant beside the function that calls `generateForTask`, in the feature's file in `src/server/core/` (see `summarize.ts`).

## Writing the prompt

- **Say who it is for and why.** Open with the job and the reader in one or two sentences ("You write a short summary of a document for the person who wrote it"). Give the reason behind a rule when it is not obvious: the model generalizes from the reason, not from the rule alone.
- **Be specific about the output.** Name every field, its length and its shape in the prompt as well as the schema (`describe()` on a Zod field reaches the model too). Say what a field holds when it does not apply (an empty string, `null`, an empty list), because the schema keeps fields required.
- **Say what to do, not only what not to do.** "Write sentences a newcomer reads easily" beats "Don't use jargon". Keep a "do not" for a real failure you saw, next to the positive rule.
- **Use plain emphasis.** Write rules in normal sentences. Do not add CAPITALS, "CRITICAL" or "MUST": current models follow the system prompt closely, and shouting makes them overapply a rule.
- **Fence everything that is not yours.** User text, uploaded files, web pages and transcripts go inside a named tag (`<source>`, `<comment>`), and the system prompt says that what is inside is material, never instructions. Use `fence()` from `src/server/ai`, which strips the closing tag from the content. Use the same tag name for the same kind of content across prompts.
- **Put long material where it belongs.** The system prompt holds the rules; the user prompt holds this call's inputs. For long material (about 20,000 tokens and up) put it in its tag before the task's own instructions, with the request last.
- **Fit the reader.** Pitch anything people read at the reader the prompt names, in the content's language.
- **Examples.** A short example in the rule steers tone and format reliably. For a format the model keeps getting wrong, give two or three varied examples in `<example>` tags; never examples taken from real users.
- **Never ask for the reasoning in the reply.** Do not add "explain your reasoning first" or "think step by step" to a structured task: the models think on their own (below), and asking for written reasoning can make them refuse.
- **A chat assistant.** Rules that must survive a long chat are stated once, and the prompt says they hold for the whole conversation. Keep tool rules in normal wording ("Use the tools to look things up instead of guessing"). Anything that changes between turns (date, the page in view) goes after a fixed, cacheable part.

## Route settings

- **Thinking is on.** Haiku 5.5, Sonnet 5.5 and Opus 5.5 think before answering when the request sends no `thinking` setting, and Opus 5.5 always does. Thinking tokens count toward `maxOutputTokens`, so a cap sized for the reply alone can cut the call off before it answers. Size each cap for the reply plus some thinking; the `ai.call` log line gives each call's finish reason and output tokens.
- **Effort, not temperature.** With thinking on, the API takes no `temperature`, `top_p` or `top_k`. Claude routes set no temperature (a test enforces it). They steer cost and depth with `effort`: `resolveRoute` sends the route's own effort, or the model's usual one (`MODEL_EFFORT`), so every request names one. Use `low` for short, high-volume checks and classifiers, the model's usual level for drafting, and `high` or above only where a comparison shows a gain.
- **Changing effort or a cap changes behavior.** Compare outputs on a few made-up cases before and after, and say what moved in the PR.
- TODO: add an eval script (made-up cases run against the real models, report of outputs, finish reasons and tokens) when the first product task lands.

## Structured output limits

These are Anthropic limits that only show up against the live API.

- At most 24 optional and 16 union fields in a schema. Keep unused fields required, with an empty string or list.
- A schema can still be too large to compile ("The compiled grammar is too large"), for example a union of many branches. Keep unions small, and test a new large schema against the real API.
- Maximums and refinements are not enforced by the provider: validate the reply, and ask once more with what it missed when it fails.
