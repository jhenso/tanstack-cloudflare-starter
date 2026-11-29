import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { Button } from "#/components/ui/button";
import { TextField } from "#/components/ui/text-field";
import { m } from "#/paraglide/messages.js";

export const Route = createFileRoute("/notes")({ component: Notes });

type Note = { id: string; body: string; createdAt: string };

/** Calls the public API (src/server/api/app.ts) and throws its error sentence. */
async function api<T>(path: string, init?: RequestInit): Promise<T> {
	const res = await fetch(`/api/v1${path}`, {
		...init,
		headers: { "content-type": "application/json", ...init?.headers },
	});
	const body = (await res.json()) as { error?: string };
	if (!res.ok)
		throw Object.assign(new Error(body.error), { status: res.status });
	return body as T;
}

function Notes() {
	const client = useQueryClient();
	const [body, setBody] = useState("");
	const notes = useQuery({
		queryKey: ["notes"],
		queryFn: () => api<{ notes: Note[] }>("/notes"),
	});
	const add = useMutation({
		mutationFn: (text: string) =>
			api<Note>("/notes", {
				method: "POST",
				body: JSON.stringify({ body: text }),
			}),
		onSuccess: () => {
			setBody("");
			client.invalidateQueries({ queryKey: ["notes"] });
		},
	});

	function submit(e: FormEvent) {
		e.preventDefault();
		if (body.trim()) add.mutate(body);
	}

	if ((notes.error as { status?: number } | null)?.status === 401)
		return (
			<p>
				<Link to="/sign-in" className="underline">
					{m.notes_sign_in_first()}
				</Link>
			</p>
		);

	return (
		<div className="flex flex-col gap-6">
			<h1 className="font-bold text-2xl">{m.notes_title()}</h1>
			<form onSubmit={submit} className="flex items-end gap-3">
				<div className="flex-1">
					<TextField
						label={m.notes_new_label()}
						value={body}
						onChange={(e) => setBody(e.target.value)}
						error={add.error?.message}
					/>
				</div>
				<Button type="submit" disabled={add.isPending}>
					{m.notes_add()}
				</Button>
			</form>
			{notes.isPending ? (
				<p className="text-muted-foreground">{m.notes_loading()}</p>
			) : notes.data?.notes.length ? (
				<ul className="flex flex-col gap-2">
					{notes.data.notes.map((n) => (
						<li key={n.id} className="rounded-md border border-border p-3">
							{n.body}
						</li>
					))}
				</ul>
			) : (
				<p className="text-muted-foreground">{m.notes_empty()}</p>
			)}
		</div>
	);
}
