// Design system: docs/design-system.md#button
import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "#/lib/cn";

const buttonVariants = cva(
	"inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60",
	{
		variants: {
			variant: {
				primary: "bg-primary text-primary-foreground hover:opacity-90",
				secondary:
					"border border-border bg-background text-foreground hover:bg-muted",
				danger: "bg-danger text-primary-foreground hover:opacity-90",
			},
			size: {
				sm: "h-8 px-3 text-sm",
				md: "h-10 px-4",
			},
		},
		defaultVariants: { variant: "primary", size: "md" },
	},
);

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
	VariantProps<typeof buttonVariants>;

export function Button({
	className,
	variant,
	size,
	type = "button",
	...props
}: ButtonProps) {
	return (
		<button
			type={type}
			className={cn(buttonVariants({ variant, size }), className)}
			{...props}
		/>
	);
}
