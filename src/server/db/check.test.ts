import { describe, expect, it } from "vitest";
import { checkDb } from "./check";
import { rlsBypassReason } from "./client";

const ok = {
	role: "myapp_app",
	superuser: false,
	bypassRls: false,
	tenantTables: [{ name: "notes", rls: true, ownedByRole: false }],
	appliedMigrations: 2,
	expectedMigrations: 2,
};

describe("db:check", () => {
	it("passes a non-owner role with RLS on and migrations applied", () => {
		expect(checkDb(ok)).toEqual([]);
	});

	it("fails a superuser, an owner, RLS off and missing migrations", () => {
		const findings = checkDb({
			...ok,
			superuser: true,
			tenantTables: [{ name: "notes", rls: false, ownedByRole: true }],
			appliedMigrations: 1,
		});
		expect(findings.map((f) => f.level)).toEqual([
			"error",
			"error",
			"error",
			"error",
		]);
	});
});

describe("rlsBypassReason", () => {
	it("names the reason RLS would not apply", () => {
		const none = {
			rolsuper: false,
			rolbypassrls: false,
			owns_tenant_tables: false,
		};
		expect(rlsBypassReason(none)).toBeNull();
		expect(rlsBypassReason({ ...none, rolbypassrls: true })).toBe(
			"has BYPASSRLS",
		);
		expect(rlsBypassReason({ ...none, owns_tenant_tables: true })).toBe(
			"owns the tenant tables",
		);
	});
});
