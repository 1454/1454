import { homedir } from "node:os";
import { join } from "node:path";

function expandHome(path: string): string {
  if (path.startsWith("~/")) {
    return join(homedir(), path.slice(2));
  }
  return path;
}

export const SCOPES = [
  "User.Read",
  "Files.ReadWrite",
  "offline_access",
] as const;

export function getConfig() {
  const clientId = process.env.ONEDRIVE_CLIENT_ID?.trim();
  const tenant = (process.env.ONEDRIVE_TENANT || "common").trim();
  const accessToken = process.env.ONEDRIVE_ACCESS_TOKEN?.trim();
  const tokenCachePath = expandHome(
    process.env.ONEDRIVE_TOKEN_CACHE?.trim() ||
      join(homedir(), ".onedrive-mcp", "token-cache.json"),
  );

  return {
    clientId,
    tenant,
    accessToken,
    tokenCachePath,
    authority: `https://login.microsoftonline.com/${tenant}`,
  };
}
