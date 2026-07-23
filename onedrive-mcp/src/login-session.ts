import type { AuthenticationResult } from "@azure/msal-node";
import { loginWithDeviceCode } from "./auth.js";
import { log } from "./logger.js";

type PendingLogin = {
  prompt: string;
  verificationUri?: string;
  userCode?: string;
  startedAt: string;
  promise: Promise<AuthenticationResult>;
  done: boolean;
  error?: string;
  account?: string;
};

let pending: PendingLogin | null = null;

function parseDeviceCodeMessage(message: string): {
  verificationUri?: string;
  userCode?: string;
} {
  const uriMatch = message.match(/https?:\/\/\S+/);
  const codeMatch =
    message.match(/code\s+([A-Z0-9]{3,}-?[A-Z0-9]{3,})/i) ||
    message.match(/\b([A-Z0-9]{3,}-[A-Z0-9]{3,})\b/);
  return {
    verificationUri: uriMatch?.[0],
    userCode: codeMatch?.[1],
  };
}

export function startLoginSession(): {
  status: "started" | "already_pending" | "already_signed_in_result";
  prompt: string;
  verificationUri?: string;
  userCode?: string;
} {
  if (pending && !pending.done) {
    return {
      status: "already_pending",
      prompt: pending.prompt,
      verificationUri: pending.verificationUri,
      userCode: pending.userCode,
    };
  }

  let resolvePrompt!: (message: string) => void;
  const promptPromise = new Promise<string>((resolve) => {
    resolvePrompt = resolve;
  });

  const promise = loginWithDeviceCode((message) => {
    resolvePrompt(message);
  });

  pending = {
    prompt: "",
    startedAt: new Date().toISOString(),
    promise,
    done: false,
  };

  promise
    .then((result) => {
      if (pending) {
        pending.done = true;
        pending.account = result.account?.username;
      }
      log("Device-code login completed for", result.account?.username);
    })
    .catch((error: unknown) => {
      if (pending) {
        pending.done = true;
        pending.error = error instanceof Error ? error.message : String(error);
      }
      log("Device-code login failed:", error);
    });

  // Synchronously we cannot have the prompt yet; caller should await waitForPrompt.
  void promptPromise.then((message) => {
    if (!pending) return;
    pending.prompt = message;
    const parsed = parseDeviceCodeMessage(message);
    pending.verificationUri = parsed.verificationUri;
    pending.userCode = parsed.userCode;
  });

  return {
    status: "started",
    prompt: "",
  };
}

export async function waitForDeviceCodePrompt(timeoutMs = 15_000): Promise<{
  status: "pending_user" | "completed" | "failed" | "timeout";
  prompt?: string;
  verificationUri?: string;
  userCode?: string;
  account?: string;
  error?: string;
  startedAt?: string;
}> {
  if (!pending) {
    return { status: "failed", error: "No login session. Call onedrive_login first." };
  }

  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (pending.prompt) {
      return {
        status: pending.done
          ? pending.error
            ? "failed"
            : "completed"
          : "pending_user",
        prompt: pending.prompt,
        verificationUri: pending.verificationUri,
        userCode: pending.userCode,
        account: pending.account,
        error: pending.error,
        startedAt: pending.startedAt,
      };
    }
    if (pending.done) {
      return {
        status: pending.error ? "failed" : "completed",
        account: pending.account,
        error: pending.error,
        startedAt: pending.startedAt,
      };
    }
    await new Promise((r) => setTimeout(r, 100));
  }

  return {
    status: "timeout",
    error: "Timed out waiting for device code from Microsoft.",
    startedAt: pending.startedAt,
  };
}

export function getLoginSessionStatus(): {
  active: boolean;
  done: boolean;
  prompt?: string;
  verificationUri?: string;
  userCode?: string;
  account?: string;
  error?: string;
  startedAt?: string;
} {
  if (!pending) return { active: false, done: false };
  return {
    active: true,
    done: pending.done,
    prompt: pending.prompt || undefined,
    verificationUri: pending.verificationUri,
    userCode: pending.userCode,
    account: pending.account,
    error: pending.error,
    startedAt: pending.startedAt,
  };
}
