# OneDrive MCP

MCP server that connects Cursor (or any MCP client) to **Microsoft OneDrive** through the Microsoft Graph API.

## What you get

| Tool | Purpose |
|------|---------|
| `onedrive_status` | Auth + account/drive info |
| `onedrive_login` / `onedrive_login_status` / `onedrive_logout` | Device-code sign-in / poll / sign-out |
| `onedrive_list` | List a folder |
| `onedrive_get` | File/folder metadata |
| `onedrive_search` | Search drive |
| `onedrive_read_text` | Read UTF-8 text files |
| `onedrive_download` / `onedrive_upload` | Local <-> OneDrive transfer |
| `onedrive_create_folder` | Create folders |
| `onedrive_move` / `onedrive_copy` / `onedrive_delete` | Organize files |

## 1. Create an Entra app

1. Open [Microsoft Entra admin center](https://entra.microsoft.com/) → **App registrations** → **New registration**
2. Name: e.g. `onedrive-mcp`
3. Supported account types:
   - Personal Microsoft accounts only, or
   - Accounts in any org directory and personal Microsoft accounts
4. Redirect URI: **Public client / native** → `https://login.microsoftonline.com/common/oauth2/nativeclient`
5. After creation:
   - Copy the **Application (client) ID**
   - **Authentication** → enable **Allow public client flows**
   - **API permissions** → Microsoft Graph **delegated**:
     - `User.Read`
     - `Files.ReadWrite`
     - `offline_access`
   - Click **Grant admin consent** if your tenant requires it (personal accounts consent at login)

## 2. Install

```bash
cd onedrive-mcp
npm install
npm run build
```

Copy env template and set your client ID:

```bash
cp .env.example .env
# edit .env → ONEDRIVE_CLIENT_ID=...
```

For personal Microsoft accounts only:

```bash
ONEDRIVE_TENANT=consumers
```

## 3. Sign in (once)

Device-code login (recommended; run in a normal terminal):

```bash
# Load env first if needed
export $(grep -v '^#' .env | xargs)
npm run auth
```

Follow the URL + code printed in the terminal. Tokens are cached at `~/.onedrive-mcp/token-cache.json`.

Check status:

```bash
npm run auth -- status
```

## 4. Add to Cursor

In Cursor MCP settings (`~/.cursor/mcp.json` or project `.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "onedrive": {
      "command": "node",
      "args": ["/ABS/PATH/TO/onedrive-mcp/dist/index.js"],
      "env": {
        "ONEDRIVE_CLIENT_ID": "YOUR-CLIENT-ID",
        "ONEDRIVE_TENANT": "common"
      }
    }
  }
}
```

Restart Cursor MCP / reload window. Then ask things like:

- “List my OneDrive root”
- “Search OneDrive for PMT”
- “Download `Work/B+L/notes.txt` to `./notes.txt`”

## Auth notes

- **Device code** is the primary flow (good for CLI / MCP).
- Optional `ONEDRIVE_ACCESS_TOKEN` skips MSAL for short-lived testing.
- Scopes: `User.Read`, `Files.ReadWrite`, `offline_access`.
- Personal OneDrive is **delegated-only** (no app-only client credentials).

## Limits

- `onedrive_read_text` defaults to 1 MB max.
- Simple upload uses PUT up to 4 MB; larger files use an upload session.
- Copy is asynchronous on Microsoft’s side (`202 Accepted`).

## Development

```bash
npm run typecheck
npm run dev          # stdio server via tsx
npm run auth -- login
```
