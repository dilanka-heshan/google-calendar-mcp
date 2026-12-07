import { z } from "zod";

const pageInput = {
  pageSize: z.number().int().min(1).max(100).default(25),
  pageToken: z.string().min(1).optional().describe("Pass nextPageToken with the same filters to continue."),
};

const calendarDateTime = z.string().datetime({ offset: true }).regex(
  /T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/,
  "Use RFC 3339 with seconds and an offset such as +05:30 or Z.",
);

export const listCalendarsInput = z.object(pageInput);
export const listEventsInput = z.object({
  ...pageInput,
  calendarId: z.string().trim().min(1).default("primary"),
  timeMin: calendarDateTime.describe("Start of the search window in RFC 3339 with a UTC offset."),
  timeMax: calendarDateTime.optional().describe("Optional end of the search window in RFC 3339 with a UTC offset."),
});
