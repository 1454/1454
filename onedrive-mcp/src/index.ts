#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerTools } from "./tools.js";
import { log } from "./logger.js";

async function main() {
  const server = new McpServer({
    name: "onedrive-mcp",
    version: "1.0.0",
  });

  registerTools(server);

  const transport = new StdioServerTransport();
  await server.connect(transport);
  log("OneDrive MCP server running on stdio");
}

main().catch((error) => {
  log("Fatal:", error);
  process.exit(1);
});
