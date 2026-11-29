// Design system: docs/design-system.md#text-field
import { type InputHTMLAttributes, useId } from "react";
import { cn } from "#/lib/cn";

export type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
	label: string;
	/** Shown under the field and read with it by screen readers. */
	error?: string;
};

export function TextField({
	label,
	error,
	className,
	id,
	...props
}: TextFieldProps) {
	const fallback = useId();
	const inputId = id ?? fallback;
	const errorId = `${inputId}-error`;
	return (
		<div className="flex flex-col gap-1">
			<label htmlFor={inputId} className="font-medium text-sm">
				{label}
			</label>
			<input
				id={inputId}
				aria-invalid={error ? true : undefined}
				aria-describedby={error ? errorId : undefined}
				className={cn(
					"h-10 rounded-md border border-border bg-background px-3 focus-visible:outline-2 focus-visible:outline-ring",
					error && "border-danger",
					className,
				)}
				{...props}
			/>
			{error ? (
				<p id={errorId} className="text-danger text-sm">
					{error}
				</p>
			) : null}
		</div>
	);
}
