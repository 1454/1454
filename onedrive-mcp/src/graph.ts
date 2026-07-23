import { createWriteStream } from "node:fs";
import { mkdir, readFile, stat } from "node:fs/promises";
import { dirname, basename } from "node:path";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import { getAccessToken } from "./auth.js";

const GRAPH = "https://graph.microsoft.com/v1.0";

export type DriveItem = {
  id: string;
  name: string;
  size?: number;
  webUrl?: string;
  createdDateTime?: string;
  lastModifiedDateTime?: string;
  folder?: { childCount?: number };
  file?: { mimeType?: string };
  parentReference?: { path?: string; id?: string; driveId?: string };
  "@microsoft.graph.downloadUrl"?: string;
};

function encodePath(path: string): string {
  const cleaned = path.replace(/^\/+/, "").replace(/\/+$/, "");
  if (!cleaned || cleaned === "." || cleaned === "root") return "";
  return cleaned
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

function itemPathUrl(path?: string): string {
  const encoded = encodePath(path ?? "");
  return encoded ? `${GRAPH}/me/drive/root:/${encoded}` : `${GRAPH}/me/drive/root`;
}

async function graphFetch(
  url: string,
  init: RequestInit = {},
): Promise<Response> {
  const token = await getAccessToken();
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (!headers.has("Content-Type") && init.body && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, { ...init, headers });
  if (!response.ok) {
    let detail = response.statusText;
    try {
      const body = (await response.json()) as {
        error?: { message?: string; code?: string };
      };
      detail = body.error?.message || body.error?.code || detail;
    } catch {
      // ignore parse errors
    }
    throw new Error(`Graph ${response.status}: ${detail}`);
  }
  return response;
}

async function graphJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await graphFetch(url, init);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function getMe() {
  return graphJson<{
    id: string;
    displayName?: string;
    userPrincipalName?: string;
    mail?: string;
  }>(`${GRAPH}/me`);
}

export async function getDrive() {
  return graphJson<{
    id: string;
    driveType?: string;
    quota?: {
      total?: number;
      used?: number;
      remaining?: number;
      deleted?: number;
      state?: string;
    };
  }>(`${GRAPH}/me/drive`);
}

export async function listChildren(path = "/"): Promise<DriveItem[]> {
  const base = itemPathUrl(path);
  const url = path && path !== "/" && path !== "root"
    ? `${base}:/children?$top=200`
    : `${GRAPH}/me/drive/root/children?$top=200`;

  const items: DriveItem[] = [];
  let next: string | undefined = url;
  while (next) {
    const page: { value: DriveItem[]; "@odata.nextLink"?: string } =
      await graphJson(next);
    items.push(...(page.value ?? []));
    next = page["@odata.nextLink"];
  }
  return items;
}

export async function getItem(path: string): Promise<DriveItem> {
  return graphJson<DriveItem>(
    `${itemPathUrl(path)}?$select=id,name,size,webUrl,createdDateTime,lastModifiedDateTime,folder,file,parentReference`,
  );
}

export async function searchItems(query: string): Promise<DriveItem[]> {
  const url = `${GRAPH}/me/drive/root/search(q='${encodeURIComponent(query)}')?$top=50`;
  const page = await graphJson<{ value: DriveItem[] }>(url);
  return page.value ?? [];
}

export async function readTextFile(path: string, maxBytes = 1_000_000): Promise<string> {
  const item = await graphJson<DriveItem>(itemPathUrl(path));
  if (!item.file) {
    throw new Error(`Not a file: ${path}`);
  }
  if (typeof item.size === "number" && item.size > maxBytes) {
    throw new Error(
      `File is ${item.size} bytes; max for read_text is ${maxBytes}. Use onedrive_download instead.`,
    );
  }

  const response = await graphFetch(`${itemPathUrl(path)}:/content`);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length > maxBytes) {
    throw new Error(
      `Downloaded ${buffer.length} bytes; max for read_text is ${maxBytes}.`,
    );
  }
  return buffer.toString("utf8");
}

export async function downloadFile(
  remotePath: string,
  localPath: string,
): Promise<{ bytes: number; localPath: string }> {
  const response = await graphFetch(`${itemPathUrl(remotePath)}:/content`);
  await mkdir(dirname(localPath), { recursive: true });
  const body = response.body;
  if (!body) throw new Error("Empty download body");

  const nodeStream = Readable.fromWeb(body as import("node:stream/web").ReadableStream);
  await pipeline(nodeStream, createWriteStream(localPath));
  const info = await stat(localPath);
  return { bytes: info.size, localPath };
}

export async function uploadFile(
  localPath: string,
  remotePath: string,
): Promise<DriveItem> {
  const data = await readFile(localPath);
  const info = await stat(localPath);
  // Simple upload supports up to 4 MB.
  if (info.size > 4 * 1024 * 1024) {
    return uploadLargeFile(localPath, remotePath, data);
  }

  return graphJson<DriveItem>(`${itemPathUrl(remotePath)}:/content`, {
    method: "PUT",
    headers: { "Content-Type": "application/octet-stream" },
    body: new Uint8Array(data),
  });
}

async function uploadLargeFile(
  localPath: string,
  remotePath: string,
  data: Buffer,
): Promise<DriveItem> {
  const session = await graphJson<{ uploadUrl: string }>(
    `${itemPathUrl(remotePath)}:/createUploadSession`,
    {
      method: "POST",
      body: JSON.stringify({
        item: {
          "@microsoft.graph.conflictBehavior": "replace",
          name: basename(remotePath),
        },
      }),
    },
  );

  const chunkSize = 320 * 1024 * 10; // 3.2 MB (multiple of 320 KiB)
  let start = 0;
  let last: DriveItem | undefined;

  while (start < data.length) {
    const end = Math.min(start + chunkSize, data.length) - 1;
    const chunk = data.subarray(start, end + 1);
    const response = await fetch(session.uploadUrl, {
      method: "PUT",
      headers: {
        "Content-Length": String(chunk.length),
        "Content-Range": `bytes ${start}-${end}/${data.length}`,
      },
      body: new Uint8Array(chunk),
    });

    if (!response.ok && response.status !== 202) {
      const text = await response.text();
      throw new Error(`Upload failed (${response.status}): ${text}`);
    }

    if (response.status === 200 || response.status === 201) {
      last = (await response.json()) as DriveItem;
    }
    start = end + 1;
  }

  if (!last) {
    throw new Error(`Upload session finished without a final item for ${localPath}`);
  }
  return last;
}

export async function createFolder(
  parentPath: string,
  name: string,
): Promise<DriveItem> {
  const parent =
    !parentPath || parentPath === "/" || parentPath === "root"
      ? `${GRAPH}/me/drive/root/children`
      : `${itemPathUrl(parentPath)}:/children`;

  return graphJson<DriveItem>(parent, {
    method: "POST",
    body: JSON.stringify({
      name,
      folder: {},
      "@microsoft.graph.conflictBehavior": "fail",
    }),
  });
}

export async function moveItem(
  path: string,
  newParentPath: string,
  newName?: string,
): Promise<DriveItem> {
  const parent = await getItem(newParentPath);
  const body: Record<string, unknown> = {
    parentReference: { id: parent.id },
  };
  if (newName) body.name = newName;

  const item = await getItem(path);
  return graphJson<DriveItem>(`${GRAPH}/me/drive/items/${item.id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function copyItem(
  path: string,
  newParentPath: string,
  newName?: string,
): Promise<{ status: string; location?: string | null }> {
  const parent = await getItem(newParentPath);
  const item = await getItem(path);
  const body: Record<string, unknown> = {
    parentReference: { driveId: parent.parentReference?.driveId, id: parent.id },
  };
  if (newName) body.name = newName;

  const token = await getAccessToken();
  const response = await fetch(`${GRAPH}/me/drive/items/${item.id}/copy`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (response.status !== 202 && !response.ok) {
    const text = await response.text();
    throw new Error(`Copy failed (${response.status}): ${text}`);
  }

  return {
    status: response.status === 202 ? "accepted" : "ok",
    location: response.headers.get("Location"),
  };
}

export async function deleteItem(path: string): Promise<void> {
  const item = await getItem(path);
  await graphFetch(`${GRAPH}/me/drive/items/${item.id}`, { method: "DELETE" });
}

export function summarizeItem(item: DriveItem) {
  const type = item.folder ? "folder" : "file";
  return {
    id: item.id,
    name: item.name,
    type,
    size: item.size,
    mimeType: item.file?.mimeType,
    childCount: item.folder?.childCount,
    webUrl: item.webUrl,
    lastModifiedDateTime: item.lastModifiedDateTime,
    path: item.parentReference?.path
      ? `${item.parentReference.path.replace("/drive/root:", "")}/${item.name}`.replace(
          /\/+/g,
          "/",
        )
      : item.name,
  };
}
