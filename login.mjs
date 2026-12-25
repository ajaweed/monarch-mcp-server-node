// One-time (or re-run when the session expires) interactive login to Monarch
// Money. Handles password login, the email-OTP-for-new-devices step Monarch
// now requires, and TOTP MFA if enabled.
//
// Saves the session token to ~/.monarch-mcp/session-node.json (mode 0o600).
//
// Run:
//   node login.mjs

import { MonarchMoney } from "@hakimelek/monarchmoney";
import os from "node:os";
import path from "node:path";

const sessionFile = path.join(os.homedir(), ".monarch-mcp", "session-node.json");

const mm = new MonarchMoney({ sessionFile });

await mm.interactiveLogin({ useSavedSession: false });

if (mm.token) {
  console.log(`Login succeeded. Session saved to ${sessionFile} (readable only by you).`);
} else {
  console.error("Login did not complete — no token was set.");
  process.exit(1);
}
