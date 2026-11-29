import { createFileRoute, Link } from "@tanstack/react-router";
import { m } from "#/paraglide/messages.js";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
	return (
		<div className="flex flex-col gap-4">
			<h1 className="font-bold text-3xl">{m.app_name()}</h1>
			<p className="text-muted-foreground">{m.home_lead()}</p>
			<div className="flex gap-3">
				<Link
					to="/sign-in"
					className="rounded-md bg-primary px-4 py-2 text-primary-foreground"
				>
					{m.home_sign_in()}
				</Link>
				<Link to="/notes" className="rounded-md border border-border px-4 py-2">
					{m.home_open_notes()}
				</Link>
			</div>
		</div>
	);
}
