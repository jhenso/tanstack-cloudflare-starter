import { chromium } from "playwright";

/**
 * Chromium for the scripts that drive a browser. CHROMIUM_PATH points at a
 * preinstalled one (cloud containers); otherwise run
 * `pnpm exec playwright install chromium` once.
 */
export function launch() {
	return chromium.launch({
		executablePath: process.env.CHROMIUM_PATH || undefined,
	});
}
