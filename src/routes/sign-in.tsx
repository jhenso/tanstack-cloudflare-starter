import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { Button } from "#/components/ui/button";
import { TextField } from "#/components/ui/text-field";
import { authClient } from "#/lib/auth-client";
import { m } from "#/paraglide/messages.js";

export const Route = createFileRoute("/sign-in")({ component: SignIn });

function SignIn() {
	const navigate = useNavigate();
	const [mode, setMode] = useState<"in" | "up">("in");
	const [error, setError] = useState<string>();
	const [busy, setBusy] = useState(false);

	async function submit(e: FormEvent<HTMLFormElement>) {
		e.preventDefault();
		const form = new FormData(e.currentTarget);
		const email = String(form.get("email"));
		const password = String(form.get("password"));
		setBusy(true);
		setError(undefined);
		const result =
			mode === "in"
				? await authClient.signIn.email({ email, password })
				: await authClient.signUp.email({
						email,
						password,
						name: String(form.get("name") ?? ""),
					});
		setBusy(false);
		if (result.error) setError(m.sign_in_error());
		else navigate({ to: "/notes" });
	}

	return (
		<form onSubmit={submit} className="flex flex-col gap-4">
			<h1 className="font-bold text-2xl">
				{mode === "in" ? m.sign_in_title() : m.sign_up_title()}
			</h1>
			{mode === "up" ? (
				<TextField
					label={m.sign_in_name()}
					name="name"
					autoComplete="name"
					required
				/>
			) : null}
			<TextField
				label={m.sign_in_email()}
				name="email"
				type="email"
				autoComplete="email"
				required
			/>
			<TextField
				label={m.sign_in_password()}
				name="password"
				type="password"
				autoComplete={mode === "in" ? "current-password" : "new-password"}
				minLength={8}
				required
				error={error}
			/>
			<div className="flex gap-3">
				<Button type="submit" disabled={busy}>
					{mode === "in" ? m.sign_in_submit() : m.sign_up_submit()}
				</Button>
				<Button
					variant="secondary"
					onClick={() => setMode(mode === "in" ? "up" : "in")}
				>
					{mode === "in" ? m.sign_in_switch_to_up() : m.sign_in_switch_to_in()}
				</Button>
			</div>
		</form>
	);
}
