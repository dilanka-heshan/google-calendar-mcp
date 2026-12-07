# Google Calendar MCP

A local TypeScript MCP server for one Google account. It follows the CSE MCP repo's tools, services, and API client layout. It exposes `list_calendars` and `list_events` over stdio.

## Setup

1. Install Node.js 22 or newer. From this folder, run `npm ci` and `npm run build`.
2. In Google Cloud, enable the **Google Calendar API**. Set up **Google Auth platform** (Branding, Audience, and Data Access). Add the two read-only scopes from `src/config/calendar.config.ts`. For an External app in Testing, add your Google account as a test user.
3. Create a **Desktop app** OAuth client. Download its JSON as `credentials.json` in this folder. Optionally copy `.env.example` to `.env` to set different paths.
4. Run `npm run auth`. Open the printed URL in your local browser, choose the Google account, and grant both permissions. The command saves `token.json`.
5. Copy the entry in `mcp.example.json` to your MCP client config. Replace the sample path with the absolute path to your `dist/index.js`, then restart the client.

Google redirects the browser to a temporary listener on `127.0.0.1`. The sign-in command verifies the response, exchanges the code for tokens, and saves the refresh token. The server uses it to obtain short-lived access tokens. External apps in Testing issue Calendar refresh tokens that expire after seven days. Run `npm run auth` again after expiry or revocation, then restart the MCP client. Keep the credentials, refresh token, and any `.env` file private. Exclude them along with `node_modules/`, `dist/`, and `.npm-cache/` when setting up Git. [Google setup](https://developers.google.com/workspace/calendar/api/quickstart/nodejs) · [Desktop OAuth](https://developers.google.com/identity/protocols/oauth2/native-app) · [Token expiry](https://developers.google.com/identity/protocols/oauth2#expiration)

## Try the tools

| Tool | Example input |
| --- | --- |
| `list_calendars` | `{}` |
| `list_events` | `{"timeMin":"2026-12-07T00:00:00+05:30","timeMax":"2026-12-14T00:00:00+05:30"}` |

`list_events` defaults to the primary calendar. Pass a `calendarId` from `list_calendars` to read another one. Use `nextPageToken` as `pageToken` with the same filters to get the next page.

## File map

| File | What it does |
| --- | --- |
| `README.md` | Setup, examples, and handoff. |
| `package.json`, `package-lock.json`, `tsconfig.json` | Commands, pinned dependency tree, and TypeScript build settings. |
| `.env.example` | Optional path overrides for OAuth credentials and the refresh token. |
| `mcp.example.json` | Example stdio client entry using the `mcpServers` format. |
| `src/index.ts` | Starts the MCP server and registers tools. |
| `src/config/calendar.config.ts` | Loads OAuth file paths and defines Calendar scopes. |
| `src/auth/authorize.ts` | Runs browser sign-in and receives the local OAuth callback. |
| `src/auth/googleOAuth.ts` | Reads Desktop credentials and saves or loads the refresh token. |
| `src/clients/calendarClient.ts` | Makes authenticated Calendar API requests and handles API errors. |
| `src/schemas/calendar.schema.ts` | Validates tool inputs and sets defaults. |
| `src/services/calendar.service.ts` | Builds Calendar queries and returns event and calendar pages. |
| `src/tools/calendar.tools.ts` | Registers tool names, descriptions, and responses. |
| `src/utils/errors.ts` | Returns user-facing errors without exposing OAuth or request details. |

## Junior developer handoff

1. Run the setup with a test account. Verify both tools, then check a shared calendar, an all-day or recurring event, and pagination with `pageSize: 1`.
2. Add automated coverage for OAuth errors, date windows, and pagination using mocked Google responses.
3. If event changes are needed, agree on which calendars users can edit, then add write tools and request the matching Google scope. For a hosted server, design per-user sign-in and token storage first. [Calendar scopes](https://developers.google.com/workspace/calendar/api/auth)
