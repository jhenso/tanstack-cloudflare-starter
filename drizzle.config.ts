import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: [".env.local", ".env"] });

export default defineConfig({
	dialect: "postgresql",
	schema: "./src/server/db/schema/index.ts",
	out: "./drizzle",
	// Migrations run as the owner; the app connects as a non-owner role
	// (docs/migrations.md, "Database roles" in docs/local-setup.md).
	dbCredentials: {
		url: process.env.DATABASE_OWNER_URL ?? process.env.DATABASE_URL ?? "",
	},
});
