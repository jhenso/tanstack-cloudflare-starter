import { paraglideVitePlugin } from "@inlang/paraglide-js";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// Storybook's own Vite config (main.ts points at it).
export default defineConfig({
	publicDir: false,
	resolve: { tsconfigPaths: true },
	plugins: [
		tailwindcss(),
		paraglideVitePlugin({
			project: "./project.inlang",
			outdir: "./src/paraglide",
			strategy: ["cookie", "preferredLanguage", "baseLocale"],
			emitReadme: false,
		}),
	],
});
