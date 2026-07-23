#!/usr/bin/env node
import { getAuthStatus, loginWithDeviceCode, logout } from "./auth.js";
import { getMe, getDrive } from "./graph.js";

async function main() {
  const command = process.argv[2] || "login";

  if (command === "logout") {
    await logout();
    console.log("Signed out.");
    return;
  }

  if (command === "status") {
    const status = await getAuthStatus();
    console.log(JSON.stringify(status, null, 2));
    if (status.signedIn && !status.usingEnvToken) {
      const me = await getMe();
      const drive = await getDrive();
      console.log(JSON.stringify({ me, drive }, null, 2));
    }
    return;
  }

  if (command !== "login") {
    console.error("Usage: npm run auth -- [login|status|logout]");
    process.exit(1);
  }

  console.log("Starting device-code login for OneDrive...");
  const result = await loginWithDeviceCode((message) => {
    console.log(message);
  });
  console.log(`Signed in as ${result.account?.username ?? "(unknown)"}`);

  const me = await getMe();
  const drive = await getDrive();
  console.log(
    JSON.stringify(
      {
        displayName: me.displayName,
        userPrincipalName: me.userPrincipalName,
        driveType: drive.driveType,
        quota: drive.quota,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
