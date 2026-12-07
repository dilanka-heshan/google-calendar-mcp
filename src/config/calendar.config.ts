import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";

// MCP hosts can spawn this process from any working directory.
const projectRoot = fileURLToPath(new URL("../../", import.meta.url));
const envPath = resolve(projectRoot, ".env");
if (existsSync(envPath)) loadEnvFile(envPath);

export const credentialsPath = resolve(
  projectRoot,
  process.env.GOOGLE_CALENDAR_CREDENTIALS_PATH || "credentials.json",
);
export const tokenPath = resolve(
  projectRoot,
  process.env.GOOGLE_CALENDAR_TOKEN_PATH || "token.json",
);

export const calendarScopes = [
  "https://www.googleapis.com/auth/calendar.calendarlist.readonly",
  "https://www.googleapis.com/auth/calendar.events.readonly",
];
