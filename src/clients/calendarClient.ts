import { loadAuthorizedClient } from "../auth/googleOAuth.js";
import { UserError } from "../utils/errors.js";

const apiBase = "https://www.googleapis.com/calendar/v3";
let authorizedClient: ReturnType<typeof loadAuthorizedClient> | undefined;

export async function calendarGet<T>(path: string, params: URLSearchParams): Promise<T> {
  // Reuse the client and its access token across requests. Retry setup after a local error.
  authorizedClient ??= loadAuthorizedClient().catch((error: unknown) => {
    authorizedClient = undefined;
    throw error;
  });
  const client = await authorizedClient;

  try {
    const response = await client.request<T>({
      url: `${apiBase}${path}?${params}`,
      timeout: 15_000,
    });
    return response.data;
  } catch (error) {
    // Google library errors can contain request headers and credential data.
    const response = (error as { response?: { status?: number; data?: { error?: unknown } } } | null)?.response;
    if (response?.data?.error === "invalid_grant" || response?.status === 401) {
      throw new UserError("Google Calendar authorization expired or was revoked. Run npm run auth and restart the MCP server.");
    }
    switch (response?.status) {
      case 403:
        throw new UserError("Google Calendar denied the request. Check API enablement, calendar permissions, or quota.");
      case 404:
        throw new UserError("Calendar not found. Check the calendar ID and your access.");
      case 429:
        throw new UserError("Google Calendar rate limit reached. Try again later.");
      default:
        throw new UserError("Could not read Google Calendar data. Check the request and your network, then retry.");
    }
  }
}
