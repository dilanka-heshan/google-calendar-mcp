// Only messages written by this project are returned to the MCP host or CLI.
export class UserError extends Error {}

export function userMessage(error: unknown, fallback: string): string {
  return error instanceof UserError ? error.message : fallback;
}
