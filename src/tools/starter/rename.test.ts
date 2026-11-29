import { describe, expect, it } from "vitest";
import { renameText } from "./rename";

describe("starter:init renames", () => {
	const to = { name: "acme-notes", title: "Acme Notes" };

	it("renames the Worker, role, database and title", () => {
		expect(
			renameText(
				'"name": "myapp-staging" postgres://myapp_app:myapp_app@127.0.0.1:5432/myapp "My App"',
				to,
			),
		).toBe(
			'"name": "acme-notes-staging" postgres://acme_notes_app:acme_notes_app@127.0.0.1:5432/acme_notes "Acme Notes"',
		);
	});
});
