// Design system: docs/design-system.md#text-field
import type { Meta, StoryObj } from "@storybook/react-vite";
import { TextField } from "./text-field";

const meta = {
	title: "UI/TextField",
	component: TextField,
	args: { label: "Email", type: "email", placeholder: "you@example.com" },
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const Filled: Story = { args: { defaultValue: "sam@example.com" } };
export const WithError: Story = {
	args: { defaultValue: "sam@", error: "Enter a full email address." },
};
export const Disabled: Story = { args: { disabled: true } };
