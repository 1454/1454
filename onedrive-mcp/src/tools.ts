import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getAuthStatus, logout } from "./auth.js";
import {
  getLoginSessionStatus,
  startLoginSession,
  waitForDeviceCodePrompt,
} from "./login-session.js";
import * as graph from "./graph.js";

function text(data: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: typeof data === "string" ? data : JSON.stringify(data, null, 2),
      },
    ],
  };
}

function errorResult(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return {
    content: [{ type: "text" as const, text: `Error: ${message}` }],
    isError: true,
  };
}

export function registerTools(server: McpServer): void {
  server.tool(
    "onedrive_status",
    "Check OneDrive auth status and signed-in account.",
    {},
    async () => {
      try {
        const status = await getAuthStatus();
        if (!status.signedIn) return text(status);
        try {
          const me = await graph.getMe();
          const drive = await graph.getDrive();
          return text({ ...status, me, drive });
        } catch {
          return text(status);
        }
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.tool(
    "onedrive_login",
    "Start Microsoft device-code login for OneDrive. Returns a verification URL and user code immediately. Open the URL, enter the code, then call onedrive_status (or onedrive_login_status) after approving.",
    {},
    async () => {
      try {
        const existing = getLoginSessionStatus();
        if (existing.active && !existing.done && existing.prompt) {
          return text({
            status: "already_pending",
            message: "Complete sign-in in your browser, then call onedrive_status.",
            verificationUri: existing.verificationUri,
            userCode: existing.userCode,
            prompt: existing.prompt,
          });
        }

        startLoginSession();
        const result = await waitForDeviceCodePrompt();
        if (result.status === "failed" || result.status === "timeout") {
          return errorResult(new Error(result.error || "Login failed"));
        }
        if (result.status === "completed") {
          return text({
            status: "completed",
            message: "Signed in successfully.",
            account: result.account,
          });
        }
        return text({
          status: "pending_user",
          message:
            "Open the verification URL, enter the user code, approve access, then call onedrive_status.",
          verificationUri: result.verificationUri,
          userCode: result.userCode,
          prompt: result.prompt,
          tip: "Prefer `npm run auth` in a terminal if the MCP tool times out while waiting for approval.",
        });
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.tool(
    "onedrive_login_status",
    "Check whether a device-code login started by onedrive_login has completed.",
    {},
    async () => {
      try {
        const session = getLoginSessionStatus();
        if (!session.active) {
          const status = await getAuthStatus();
          return text({ session: "none", auth: status });
        }
        return text({
          session: session.done
            ? session.error
              ? "failed"
              : "completed"
            : "pending_user",
          ...session,
        });
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.tool(
    "onedrive_logout",
    "Clear cached OneDrive credentials from this machine.",
    {},
    async () => {
      try {
        await logout();
        return text({ message: "Signed out. Token cache cleared." });
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.tool(
    "onedrive_list",
    "List files and folders in a OneDrive path (default: root).",
    {
      path: z
        .string()
        .optional()
        .describe('Folder path, e.g. "/" or "Documents/Projects"'),
    },
    async ({ path }) => {
      try {
        const items = await graph.listChildren(path || "/");
        return text({
          path: path || "/",
          count: items.length,
          items: items.map(graph.summarizeItem),
        });
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.tool(
    "onedrive_get",
    "Get metadata for a OneDrive file or folder by path.",
    {
      path: z.string().describe('Item path, e.g. "Documents/report.docx"'),
    },
    async ({ path }) => {
      try {
        const item = await graph.getItem(path);
        return text(graph.summarizeItem(item));
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.tool(
    "onedrive_search",
    "Search OneDrive for files and folders by name/content keywords.",
    {
      query: z.string().describe("Search query"),
    },
    async ({ query }) => {
      try {
        const items = await graph.searchItems(query);
        return text({
          query,
          count: items.length,
          items: items.map(graph.summarizeItem),
        });
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.tool(
    "onedrive_read_text",
    "Read a text file from OneDrive (UTF-8). Rejects large binaries; use onedrive_download for those.",
    {
      path: z.string().describe("Remote file path"),
      maxBytes: z
        .number()
        .int()
        .positive()
        .optional()
        .describe("Max bytes to read (default 1000000)"),
    },
    async ({ path, maxBytes }) => {
      try {
        const content = await graph.readTextFile(path, maxBytes ?? 1_000_000);
        return text(content);
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.tool(
    "onedrive_download",
    "Download a OneDrive file to a local path on this machine.",
    {
      remotePath: z.string().describe("OneDrive file path"),
      localPath: z.string().describe("Absolute or relative local destination path"),
    },
    async ({ remotePath, localPath }) => {
      try {
        const result = await graph.downloadFile(remotePath, localPath);
        return text(result);
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.tool(
    "onedrive_upload",
    "Upload a local file to OneDrive (creates or replaces the remote path).",
    {
      localPath: z.string().describe("Local file path"),
      remotePath: z
        .string()
        .describe('Destination OneDrive path, e.g. "Documents/notes.txt"'),
    },
    async ({ localPath, remotePath }) => {
      try {
        const item = await graph.uploadFile(localPath, remotePath);
        return text(graph.summarizeItem(item));
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.tool(
    "onedrive_create_folder",
    "Create a folder under a OneDrive parent path.",
    {
      parentPath: z
        .string()
        .optional()
        .describe('Parent folder path (default "/")'),
      name: z.string().describe("New folder name"),
    },
    async ({ parentPath, name }) => {
      try {
        const item = await graph.createFolder(parentPath || "/", name);
        return text(graph.summarizeItem(item));
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.tool(
    "onedrive_move",
    "Move or rename a OneDrive item.",
    {
      path: z.string().describe("Current item path"),
      newParentPath: z.string().describe("Destination parent folder path"),
      newName: z.string().optional().describe("Optional new name"),
    },
    async ({ path, newParentPath, newName }) => {
      try {
        const item = await graph.moveItem(path, newParentPath, newName);
        return text(graph.summarizeItem(item));
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.tool(
    "onedrive_copy",
    "Copy a OneDrive item to another folder (async on Microsoft side).",
    {
      path: z.string().describe("Source item path"),
      newParentPath: z.string().describe("Destination parent folder path"),
      newName: z.string().optional().describe("Optional new name"),
    },
    async ({ path, newParentPath, newName }) => {
      try {
        const result = await graph.copyItem(path, newParentPath, newName);
        return text(result);
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.tool(
    "onedrive_delete",
    "Delete a OneDrive file or folder (moves to recycle bin when supported).",
    {
      path: z.string().describe("Item path to delete"),
      confirm: z
        .boolean()
        .describe("Must be true to confirm deletion"),
    },
    async ({ path, confirm }) => {
      try {
        if (!confirm) {
          return errorResult(
            new Error('Set confirm=true to delete. This is a safety check.'),
          );
        }
        await graph.deleteItem(path);
        return text({ message: `Deleted: ${path}` });
      } catch (error) {
        return errorResult(error);
      }
    },
  );
}
