import { z } from "zod";
import { calendarGet } from "../clients/calendarClient.js";
import { listCalendarsInput, listEventsInput } from "../schemas/calendar.schema.js";
import { UserError } from "../utils/errors.js";

type Calendar = {
  id: string;
  summary?: string;
  summaryOverride?: string;
  primary?: boolean;
  timeZone?: string;
  accessRole?: string;
};
type EventTime = { date?: string; dateTime?: string; timeZone?: string };
type Event = {
  id: string;
  summary?: string;
  start?: EventTime;
  end?: EventTime;
  status?: string;
  htmlLink?: string;
};
type GooglePage<T> = { items?: T[]; nextPageToken?: string };

export async function listCalendars({ pageSize, pageToken }: z.infer<typeof listCalendarsInput>) {
  const params = new URLSearchParams({
    maxResults: String(pageSize),
    fields: "nextPageToken,items(id,summary,summaryOverride,primary,timeZone,accessRole)",
  });
  if (pageToken) params.set("pageToken", pageToken);
  const result = await calendarGet<GooglePage<Calendar>>("/users/me/calendarList", params);
  return { items: result.items ?? [], nextPageToken: result.nextPageToken };
}

export async function listEvents(input: z.infer<typeof listEventsInput>) {
  const { calendarId, timeMin, timeMax, pageSize, pageToken } = input;
  if (timeMax && Date.parse(timeMax) <= Date.parse(timeMin)) {
    throw new UserError("timeMax must be later than timeMin.");
  }

  // Expand recurring events so the client sees individual occurrences in start-time order.
  const params = new URLSearchParams({
    timeMin,
    maxResults: String(pageSize),
    singleEvents: "true",
    orderBy: "startTime",
    fields: "nextPageToken,items(id,summary,start,end,status,htmlLink)",
  });
  if (timeMax) params.set("timeMax", timeMax);
  if (pageToken) params.set("pageToken", pageToken);

  const result = await calendarGet<GooglePage<Event>>(`/calendars/${encodeURIComponent(calendarId)}/events`, params);
  // Timed events use dateTime. All-day events keep Google's date and exclusive end date.
  return { items: result.items ?? [], nextPageToken: result.nextPageToken };
}
