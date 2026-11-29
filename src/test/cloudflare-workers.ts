// Stand-in for the `cloudflare:workers` module in Vitest (vitest.config.ts):
// bindings come from process.env there.
export const env = process.env as unknown as Env;
