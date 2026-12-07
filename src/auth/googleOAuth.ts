import { randomUUID } from "node:crypto";
import { readFile, rename, rm, writeFile } from "node:fs/promises";
import { OAuth2Client } from "google-auth-library";
import { relative } from "node:path";
import { z } from "zod";
import { credentialsPath, tokenPath } from "../config/calendar.config.js";
import { UserError } from "../utils/errors.js";

const desktopCredentials = z.object({
  installed: z.object({
    client_id: z.string().min(1),
    client_secret: z.string().min(1),
  }),
});
const savedToken = z.object({ refresh_token: z.string().min(1) });

async function readJson(path: string): Promise<unknown> {
  return JSON.parse(await readFile(path, "utf8"));
}

export async function createOAuthClient(): Promise<OAuth2Client> {
  const raw = await readJson(credentialsPath).catch(() => {
    throw new UserError("Could not read credentials.json. Download a Google Desktop app OAuth client and check the configured path.");
  });
  const result = desktopCredentials.safeParse(raw);
  if (!result.success) {
    throw new UserError("Use the JSON for a Google Desktop app OAuth client. It must contain an installed section.");
  }
  const { client_id, client_secret } = result.data.installed;
  return new OAuth2Client(client_id, client_secret);
}

export async function loadAuthorizedClient(): Promise<OAuth2Client> {
  const client = await createOAuthClient();
  const token = savedToken.safeParse(await readJson(tokenPath).catch(() => null));
  if (!token.success) {
    throw new UserError("Google Calendar sign-in is required. Run npm run auth from the project folder.");
  }
  // The Google library fetches and refreshes the short-lived access token as needed.
  client.setCredentials(token.data);
  return client;
}

export async function saveRefreshToken(refreshToken: string): Promise<void> {
  if (relative(credentialsPath, tokenPath) === "") {
    throw new UserError("Set different paths for the Google OAuth credentials and refresh token.");
  }
  const temporaryPath = `${tokenPath}.${randomUUID()}.tmp`;
  try {
    // Replace the old token only after the new file has been written successfully.
    await writeFile(temporaryPath, JSON.stringify({ refresh_token: refreshToken }) + "\n", {
      flag: "wx",
      mode: 0o600,
    });
    await rename(temporaryPath, tokenPath);
  } catch {
    throw new UserError("Could not save the refresh token. Check that its configured folder exists and is writable.");
  } finally {
    await rm(temporaryPath, { force: true }).catch(() => undefined);
  }
}
