import type { StorybookConfig } from "@storybook/react-vite";

// The design site (docs/design-system.md). Its own Vite config on purpose:
// only Tailwind, the `#/` alias and the message compiler, never the TanStack
// Start or Cloudflare plugins, so stories load components alone.
const config: StorybookConfig = {
	framework: {
		name: "@storybook/react-vite",
		options: { builder: { viteConfigPath: ".storybook/vite.config.ts" } },
	},
	stories: ["../src/**/*.stories.tsx"],
	addons: ["@storybook/addon-a11y"],
	core: { disableTelemetry: true },
};

export default config;
