import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import {
  PublicClientApplication,
  type AuthenticationResult,
  type Configuration,
  type DeviceCodeRequest,
  type ICachePlugin,
  type TokenCacheContext,
} from "@azure/msal-node";
import { getConfig, SCOPES } from "./config.js";
import { log } from "./logger.js";

class FileCachePlugin implements ICachePlugin {
  constructor(private readonly cachePath: string) {}

  async beforeCacheAccess(context: TokenCacheContext): Promise<void> {
    try {
      const data = await readFile(this.cachePath, "utf8");
      context.tokenCache.deserialize(data);
    } catch {
      // No cache yet.
    }
  }

  async afterCacheAccess(context: TokenCacheContext): Promise<void> {
    if (!context.cacheHasChanged) return;
    await mkdir(dirname(this.cachePath), { recursive: true });
    await writeFile(this.cachePath, context.tokenCache.serialize(), "utf8");
  }
}

let pca: PublicClientApplication | null = null;

function getPca(): PublicClientApplication {
  if (pca) return pca;

  const { clientId, authority, tokenCachePath } = getConfig();
  if (!clientId) {
    throw new Error(
      "ONEDRIVE_CLIENT_ID is not set. Create an Entra public-client app and set the client ID. See README.",
    );
  }

  const config: Configuration = {
    auth: {
      clientId,
      authority,
    },
    cache: {
      cachePlugin: new FileCachePlugin(tokenCachePath),
    },
  };

  pca = new PublicClientApplication(config);
  return pca;
}

async function getAccount() {
  const accounts = await getPca().getTokenCache().getAllAccounts();
  return accounts[0] ?? null;
}

export async function getAccessToken(): Promise<string> {
  const { accessToken } = getConfig();
  if (accessToken) return accessToken;

  const app = getPca();
  const account = await getAccount();
  if (!account) {
    throw new Error(
      "Not signed in. Run `npm run auth` (or the onedrive_login tool) and complete device-code sign-in.",
    );
  }

  try {
    const silent = await app.acquireTokenSilent({
      account,
      scopes: [...SCOPES],
    });
    if (!silent?.accessToken) {
      throw new Error("Silent token acquisition returned no access token.");
    }
    return silent.accessToken;
  } catch {
    throw new Error(
      "Cached credentials expired or invalid. Run `npm run auth` again.",
    );
  }
}

export async function loginWithDeviceCode(
  onMessage: (message: string) => void = (message) => log(message),
): Promise<AuthenticationResult> {
  const app = getPca();
  const request: DeviceCodeRequest = {
    scopes: [...SCOPES],
    deviceCodeCallback: (response) => {
      onMessage(response.message);
    },
  };

  const result = await app.acquireTokenByDeviceCode(request);
  if (!result?.accessToken) {
    throw new Error("Device-code login failed: no access token returned.");
  }
  return result;
}

export async function logout(): Promise<void> {
  const app = getPca();
  const accounts = await app.getTokenCache().getAllAccounts();
  for (const account of accounts) {
    await app.getTokenCache().removeAccount(account);
  }
}

export async function getAuthStatus(): Promise<{
  signedIn: boolean;
  username?: string;
  name?: string;
  homeAccountId?: string;
  usingEnvToken: boolean;
}> {
  const { accessToken } = getConfig();
  if (accessToken) {
    return { signedIn: true, usingEnvToken: true, username: "(env token)" };
  }

  try {
    const account = await getAccount();
    if (!account) {
      return { signedIn: false, usingEnvToken: false };
    }
    return {
      signedIn: true,
      usingEnvToken: false,
      username: account.username,
      name: account.name,
      homeAccountId: account.homeAccountId,
    };
  } catch (error) {
    return {
      signedIn: false,
      usingEnvToken: false,
      username: error instanceof Error ? error.message : String(error),
    };
  }
}
