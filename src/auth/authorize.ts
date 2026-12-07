import { CodeChallengeMethod } from "google-auth-library";
import { createHash, randomBytes } from "node:crypto";
import { once } from "node:events";
import { createServer, type Server } from "node:http";
import { calendarScopes } from "../config/calendar.config.js";
import { UserError, userMessage } from "../utils/errors.js";
import { createOAuthClient, saveRefreshToken } from "./googleOAuth.js";

const loopback = "127.0.0.1";
const callbackPath = "/oauth2callback";

function waitForCode(server: Server, state: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new UserError("Sign-in timed out. Run npm run auth again.")), 5 * 60_000);
    server.once("close", () => clearTimeout(timeout));
    server.once("error", reject);
    server.on("request", (request, response) => {
      const requestPath = request.url?.startsWith("/") ? request.url : "/";
      const url = new URL(`http://${loopback}${requestPath}`);
      response.setHeader("Content-Type", "text/plain; charset=utf-8");
      response.setHeader("Cache-Control", "no-store");
      if (request.method !== "GET" || url.pathname !== callbackPath) {
        response.writeHead(404).end("Not found.");
        return;
      }
      // State ties the callback to this sign-in attempt. Ignore unrelated requests.
      if (url.searchParams.get("state") !== state) {
        response.writeHead(400).end("Invalid sign-in state.");
        return;
      }

      const code = url.searchParams.get("code");
      if (url.searchParams.has("error") || !code) {
        response.writeHead(400).end("Access was not granted. Return to the terminal.", () => {
          reject(new UserError("Google Calendar access was not granted."));
        });
        return;
      }
      response.end("Google responded. Return to the terminal to finish sign-in.", () => resolve(code));
    });
  });
}

async function authorize(): Promise<void> {
  const credentials = await createOAuthClient();
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");

  // Google sends the one-time authorization code to this temporary local listener.
  const server = createServer();
  let code: string;
  let redirectUri: string;
  try {
    await once(server.listen(0, loopback), "listening");
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("No callback port.");
    redirectUri = `http://${loopback}:${address.port}${callbackPath}`;
    const url = credentials.generateAuthUrl({
      redirect_uri: redirectUri,
      scope: calendarScopes,
      access_type: "offline",
      prompt: "consent",
      state,
      code_challenge: challenge,
      code_challenge_method: CodeChallengeMethod.S256,
    });
    const callback = waitForCode(server, state);
    console.log(`Open this URL in a browser on this computer:\n${url}`);
    code = await callback;
  } finally {
    server.close();
    server.closeAllConnections();
  }

  // PKCE binds the code exchange to the process that started sign-in.
  const { tokens } = await credentials.getToken({
    code,
    codeVerifier: verifier,
    redirect_uri: redirectUri,
  });
  const grantedScopes = tokens.scope?.split(/\s+/);
  if (grantedScopes && !calendarScopes.every((scope) => grantedScopes.includes(scope))) {
    throw new UserError("Approve both Calendar permissions and run npm run auth again.");
  }
  if (!tokens.refresh_token) {
    throw new UserError("Google did not issue a refresh token. Run npm run auth again and approve access.");
  }
  await saveRefreshToken(tokens.refresh_token);
  console.log("Google Calendar authorization saved. Restart your MCP server if it is already running.");
}

authorize().catch((error: unknown) => {
  console.error(userMessage(error, "Google Calendar sign-in failed. Check your network and OAuth setup."));
  process.exitCode = 1;
});
