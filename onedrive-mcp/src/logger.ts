/** MCP stdio uses stdout for JSON-RPC. All logs must go to stderr. */
export function log(...args: unknown[]): void {
  console.error("[onedrive-mcp]", ...args);
}
