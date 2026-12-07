import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerCalendarTools } from "./tools/calendar.tools.js";

const server = new McpServer({ name: "google-calendar-mcp", version: "0.1.0" });
registerCalendarTools(server);

// Stdout is reserved for MCP protocol messages. Startup errors go to stderr.
server.connect(new StdioServerTransport()).catch(() => {
  console.error("Could not start the Google Calendar MCP server.");
  process.exitCode = 1;
});
