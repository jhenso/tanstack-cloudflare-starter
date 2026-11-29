import { cloudflare } from "@cloudflare/vite-plugin";
import { paraglideVitePlugin } from "@inlang/paraglide-js";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// One id per build, shared by the Worker and the browser code, so Sentry
// issues say which deploy they started in (src/lib/app-version.ts).
process.env.APP_BUILD_ID ??= `${process.env.GITHUB_SHA?.slice(0, 7) ?? "local"}-${Date.now().toString(36)}`;

export default defineConfig({
	define: {
		"import.meta.env.VITE_BUILD_ID": JSON.stringify(process.env.APP_BUILD_ID),
	},
	resolve: { tsconfigPaths: true },
	plugins: [
		cloudflare({ viteEnvironment: { name: "ssr" } }),
		tailwindcss(),
		tanstackStart(),
		viteReact(),
		// Compiles messages/*.json into src/paraglide (docs/i18n.md).
		paraglideVitePlugin({
			project: "./project.inlang",
			outdir: "./src/paraglide",
			strategy: ["cookie", "preferredLanguage", "baseLocale"],
			// Keep in step with `pnpm i18n:compile` in package.json.
			emitReadme: false,
		}),
	],
});
