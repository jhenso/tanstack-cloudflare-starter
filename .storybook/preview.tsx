import type { Decorator, Preview } from "@storybook/react-vite";
import { useEffect } from "react";
import "#/styles.css";

// Light or dark from the toolbar: the `.dark` class the app uses.
const withTheme: Decorator = (Story, context) => {
	const dark = context.globals.mode === "dark";
	useEffect(() => {
		document.documentElement.classList.toggle("dark", dark);
	}, [dark]);
	return (
		<div className="bg-background p-6 text-foreground">
			<Story />
		</div>
	);
};

const preview: Preview = {
	decorators: [withTheme],
	globalTypes: {
		mode: {
			description: "Light or dark",
			toolbar: { items: ["light", "dark"], dynamicTitle: true },
		},
	},
	initialGlobals: { mode: "light" },
	parameters: {
		// The a11y panel fails on violations; CI runs the same rules
		// (pnpm storybook:a11y).
		a11y: { test: "error" },
	},
};

export default preview;
