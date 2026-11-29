import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

/** Gzipped sizes in bytes of the browser's JS and CSS, by kind. */
export type Sizes = { totalJs: number; largestJs: number; css: number };

/**
 * Limits in kB gzipped (D-20261129-bundle-budget). Raise one only with a
 * reason in the PR; a page that grows past these is slower on school and
 * phone networks.
 */
export const LIMITS: Sizes = { totalJs: 220, largestJs: 140, css: 20 };

/** Growth a PR may add over main's last build before it fails, in kB. */
export const GROWTH_KB = 2;

export function measure(dir = "dist/client/assets"): Sizes {
	const sizes: Sizes = { totalJs: 0, largestJs: 0, css: 0 };
	for (const file of readdirSync(dir)) {
		const gz = gzipSync(readFileSync(join(dir, file))).length;
		if (file.endsWith(".js")) {
			sizes.totalJs += gz;
			sizes.largestJs = Math.max(sizes.largestJs, gz);
		} else if (file.endsWith(".css")) sizes.css += gz;
	}
	return sizes;
}

/** What is over budget, or grew more than GROWTH_KB past `base`. */
export function problems(sizes: Sizes, base?: Sizes): string[] {
	const out: string[] = [];
	for (const key of Object.keys(LIMITS) as (keyof Sizes)[]) {
		const kb = sizes[key] / 1024;
		if (kb > LIMITS[key])
			out.push(
				`${key}: ${kb.toFixed(1)} kB is over the ${LIMITS[key]} kB limit`,
			);
		if (base) {
			const grew = (sizes[key] - base[key]) / 1024;
			if (grew > GROWTH_KB)
				out.push(
					`${key}: grew ${grew.toFixed(1)} kB over main (allowed ${GROWTH_KB} kB)`,
				);
		}
	}
	return out;
}
