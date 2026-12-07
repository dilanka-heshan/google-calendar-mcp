import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { listCalendarsInput, listEventsInput } from "../schemas/calendar.schema.js";
import { listCalendars, listEvents } from "../services/calendar.service.js";
import { userMessage } from "../utils/errors.js";

function textContent(text: string) {
  return [{ type: "text" as const, text }];
}

async function toolResult(action: () => Promise<unknown>) {
  try {
    return { content: textContent(JSON.stringify(await action())) };
  } catch (error) {
    return { isError: true, content: textContent(userMessage(error, "Could not read Google Calendar data.")) };
  }
}

export function registerCalendarTools(server: McpServer): void {
  const annotations = { readOnlyHint: true, openWorldHint: true };
  server.registerTool("list_calendars", {
    description: "List calendars in the signed-in Google account, including IDs for list_events.",
    inputSchema: listCalendarsInput.shape,
    annotations,
  }, (input) => toolResult(() => listCalendars(input)));

  server.registerTool("list_events", {
    description: "List events overlapping a time window, including recurring occurrences. Defaults to the primary calendar.",
    inputSchema: listEventsInput.shape,
    annotations,
  }, (input) => toolResult(() => listEvents(input)));
}
